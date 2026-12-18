/**
 * Cloudflare Worker: Gemini AI Assistant Proxy for Portfolio
 * Enhanced with Gemini Function Calling, 200k Token Ceiling Guard & 10 req/min Rate Limiting
 * Author: Duong Doan Thuan Portfolio Assistant
 */

import localPortfolioData from "../../src/data/portfolioData.json";
import localDocsBundle from "./docsBundle.json";

// List of allowed origins for CORS
const ALLOWED_ORIGINS = [
  "https://thuandd.pages.dev",
  "https://ayana0409.github.io",
  "https://ayana0409.github.io/Portfolio",
  "https://ayana0409.github.io/portfolio"
];

// Default GitHub Raw URL for dynamic live data fetching
const DEFAULT_DATA_URL =
  "https://raw.githubusercontent.com/ayana0409/portfolio/main/src/data/portfolioData.json";

// Default GitHub Raw Base URL for repository documentation
const DEFAULT_DOCS_BASE_URL =
  "https://raw.githubusercontent.com/ayana0409/portfolio/main";

// In-memory cache for ultra-fast Edge response (TTL: 5 minutes for data, 10 minutes for docs)
let cachedPortfolioData = null;
let lastCacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const docCache = new Map();
const DOC_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

// In-memory sliding window rate limiter per client IP
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute window

/**
 * Checks sliding window rate limit (Max 10 requests per minute by default)
 * @param {string} clientIp
 * @param {number} maxRequests
 * @returns {{ allowed: boolean, retryAfterSeconds?: number }}
 */
function checkRateLimit(clientIp, maxRequests = 10) {
  const now = Date.now();
  const timestamps = rateLimitMap.get(clientIp) || [];
  const validTimestamps = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (validTimestamps.length >= maxRequests) {
    const oldest = validTimestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
    };
  }

  validTimestamps.push(now);
  rateLimitMap.set(clientIp, validTimestamps);

  // Periodic memory cleanup to prevent memory leaks in long-running isolates
  if (rateLimitMap.size > 500) {
    for (const [ip, list] of rateLimitMap.entries()) {
      if (list.every((ts) => now - ts >= RATE_LIMIT_WINDOW_MS)) {
        rateLimitMap.delete(ip);
      }
    }
  }

  return { allowed: true };
}

/**
 * Conservative token count estimation based on character length
 * (Assumes ~3 characters per token for mixed Vietnamese, English, and Code)
 * @param {string} text
 * @returns {number}
 */
function estimateTokenCount(text) {
  if (!text || typeof text !== "string") return 0;
  return Math.ceil(text.length / 3);
}

/**
 * Estimates total tokens for system instructions and content turns
 * @param {Array<object>} contents
 * @param {string} systemInstruction
 * @returns {number}
 */
function estimateTotalTokens(contents, systemInstruction = "") {
  let totalChars = systemInstruction.length;
  for (const turn of contents) {
    if (Array.isArray(turn.parts)) {
      for (const part of turn.parts) {
        if (part.text) totalChars += part.text.length;
        if (part.functionCall) totalChars += JSON.stringify(part.functionCall).length;
        if (part.functionResponse) totalChars += JSON.stringify(part.functionResponse).length;
      }
    }
  }
  return Math.ceil(totalChars / 3);
}

/**
 * Sanitizes repository document path to prevent directory traversal
 * @param {string} rawPath
 * @returns {string | null}
 */
function sanitizeDocPath(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return null;
  const normalized = rawPath.trim().replace(/^(\.\/|\/)+/, "");

  // Block path traversal and protocols
  if (
    normalized.includes("..") ||
    normalized.includes("://") ||
    normalized.includes("\\") ||
    normalized.startsWith("/")
  ) {
    return null;
  }

  // Restrict to safe documentation formats
  if (
    !normalized.endsWith(".md") &&
    !normalized.endsWith(".txt") &&
    !normalized.endsWith(".json")
  ) {
    return null;
  }

  return normalized;
}

/**
 * Normalizes Markdown links in AI response to prevent broken rendering:
 * Recombines links broken across newlines: [label]\n(url) or **[label]**\n(url) -> [label](url)
 * @param {string} raw
 * @returns {string}
 */
function normalizeMarkdownLinks(raw) {
  if (!raw || typeof raw !== "string") return "";
  let text = raw;

  // 0. **[label](url)** -> [label](url)
  text = text.replace(/\*\*\[([^\]]+)\]\s*(\r?\n\s*)?\(([^\s)]+)\)\*\*/g, "[$1]($3)");

  // 1. **[label]**\n(url) or **[label]**(url) -> [label](url)
  text = text.replace(/\*\*\[([^\]]+)\]\*\*\s*(\r?\n\s*)?\(([^\s)]+)\)/g, "[$1]($3)");

  // 2. [**label**]\n(url) or [**label**](url) -> [label](url)
  text = text.replace(/\[\*\*([^\]]+)\*\*\]\s*(\r?\n\s*)?\(([^\s)]+)\)/g, "[$1]($3)");

  // 3. [label]\n(url) -> [label](url) (newlines between ] and ()
  text = text.replace(/\[([^\]]+)\]\s*\r?\n\s*\(([^\s)]+)\)/g, "[$1]($2)");

  // 4. Accidental spaces between ] and (: [label] (url)
  text = text.replace(/\[([^\]]+)\]\s+\(([^\s)]+)\)/g, "[$1]($2)");

  return text;
}

// Map common aliases or fuzzy paths to actual documentation files
const DOC_ALIASES = {
  "docs/projects/quickbite.md": "docs/projects/quick-bite/quick-bite-readme.md",
  "docs/projects/quick-bite.md": "docs/projects/quick-bite/quick-bite-readme.md",
  "docs/projects/quick-bite/payment.md": "docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md",
  "docs/projects/quickbite-payment.md": "docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md",
  "docs/projects/payment.md": "docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md",
  "docs/projects/inventory.md": "docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md",
  "docs/projects/database.md": "docs/projects/quick-bite/quickbite-database-design.md",
  "docs/projects/sso.md": "docs/projects/quick-bite/quickbite-sso-integration-guide.md",
  "docs/projects/quick-bite/identity.md": "docs/projects/quick-bite/quick-bite-identity-order-abp-guide.md",
  "docs/projects/quick-bite/order.md": "docs/projects/quick-bite/quick-bite-identity-order-abp-guide.md",
  "docs/projects/quick-bite/endpoints.md": "docs/projects/quick-bite/quick-bite-endpoints_summary.md",
  "docs/projects/quick-bite/quicksign.md": "docs/projects/quick-bite/quick-bite-order-electronic-bill-quicksign-design.md",
  "docs/projects/quick-bite/electronic-bill.md": "docs/projects/quick-bite/quick-bite-order-electronic-bill-quicksign-design.md",
  // Backward-compatible aliases for moved QuickBite docs
  "docs/projects/quick-bite-admin-page-guide.md": "docs/projects/quick-bite/quick-bite-admin-page-guide.md",
  "docs/projects/quick-bite-catalog-notification-gateway-nestjs-guide.md": "docs/projects/quick-bite/quick-bite-catalog-notification-gateway-nestjs-guide.md",
  "docs/projects/quick-bite-document-be.md": "docs/projects/quick-bite/quick-bite-document-be.md",
  "docs/projects/quick-bite-document-fe.md": "docs/projects/quick-bite/quick-bite-document-fe.md",
  "docs/projects/quick-bite-payment-inventory-springboot-guide.md": "docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md",
  "docs/projects/quick-bite-readme.md": "docs/projects/quick-bite/quick-bite-readme.md",
  "docs/projects/quick-bite-user-page-guide.md": "docs/projects/quick-bite/quick-bite-user-page-guide.md",
  "docs/projects/quickbite-database-design.md": "docs/projects/quick-bite/quickbite-database-design.md",
  "docs/projects/quickbite-event-constants.txt": "docs/projects/quick-bite/quickbite-event-constants.txt",
  "docs/projects/quickbite-sso-integration-guide.md": "docs/projects/quick-bite/quickbite-sso-integration-guide.md",
  "docs/projects/shorter-link-backend.md": "docs/projects/shorter-link/shorter-link-be-readme.md",
  "docs/projects/shorter-link-frontend.md": "docs/projects/shorter-link/shorter-link-fe-readme.md",
  "docs/projects/shorter-link-websocket.md": "docs/projects/shorter-link/shorter-link-ws-readme.md",
  // Backward-compatible aliases for moved Shorter Link docs
  "docs/projects/shorter-link-be-readme.md": "docs/projects/shorter-link/shorter-link-be-readme.md",
  "docs/projects/shorter-link-fe-readme.md": "docs/projects/shorter-link/shorter-link-fe-readme.md",
  "docs/projects/shorter-link-ws-readme.md": "docs/projects/shorter-link/shorter-link-ws-readme.md",
  "docs/projects/shorter-link-readme.md": "docs/projects/shorter-link/shorter-link-readme.md",
  "docs/projects/shorter-link.md": "docs/projects/shorter-link/shorter-link.md",
  "docs/projects/quicktest.md": "docs/projects/quick-test/quick-test-readme.md",
  "docs/projects/quick-test.md": "docs/projects/quick-test/quick-test-readme.md",
  "docs/projects/quicktest-readme.md": "docs/projects/quick-test/quick-test-readme.md",
  "docs/projects/quicktest-architecture.md": "docs/projects/quick-test/quick-test-architecture.md",
  "docs/projects/quick-test-architecture.md": "docs/projects/quick-test/quick-test-architecture.md",
  "docs/projects/quicktest-flows.md": "docs/projects/quick-test/quick-test-system-flows.md",
  "docs/projects/quick-test-system-flows.md": "docs/projects/quick-test/quick-test-system-flows.md",
  "docs/projects/quicktest-be.md": "docs/projects/quick-test/quick-test-be-readme.md",
  "docs/projects/quick-test-be.md": "docs/projects/quick-test/quick-test-be-readme.md",
  "docs/projects/quicktest-backend.md": "docs/projects/quick-test/quick-test-be-readme.md",
  "docs/projects/quick-test-backend.md": "docs/projects/quick-test/quick-test-be-readme.md",
  "docs/projects/quicktest-fe.md": "docs/projects/quick-test/quick-test-fe-readme.md",
  "docs/projects/quick-test-fe.md": "docs/projects/quick-test/quick-test-fe-readme.md",
  "docs/projects/quicktest-frontend.md": "docs/projects/quick-test/quick-test-fe-readme.md",
  "docs/projects/quick-test-frontend.md": "docs/projects/quick-test/quick-test-fe-readme.md",
  // Backward-compatible aliases for moved QuickTest docs & new proctoring doc
  "docs/projects/quick-test-readme.md": "docs/projects/quick-test/quick-test-readme.md",
  "docs/projects/quick-test-be-readme.md": "docs/projects/quick-test/quick-test-be-readme.md",
  "docs/projects/quick-test-fe-readme.md": "docs/projects/quick-test/quick-test-fe-readme.md",
  "docs/projects/quick-test/proctoring.md": "docs/projects/quick-test/quick-test-proctoring-realtime-rearchitecture.md",
  "docs/projects/quick-test-proctoring.md": "docs/projects/quick-test/quick-test-proctoring-realtime-rearchitecture.md",
  "docs/projects/quicktest-proctoring.md": "docs/projects/quick-test/quick-test-proctoring-realtime-rearchitecture.md",
  "docs/projects/quicksign.md": "docs/projects/quick-sign/quick-sign-readme.md",
  "docs/projects/quick-sign.md": "docs/projects/quick-sign/quick-sign-readme.md",
  "docs/projects/quick-sign/readme.md": "docs/projects/quick-sign/quick-sign-readme.md",
  "docs/projects/quick-sign/spec.md": "docs/projects/quick-sign/quick-sign_system_specification.md",
  "docs/projects/quick-sign/architecture.md": "docs/projects/quick-sign/quick-sign_software_architecture.md",
  "docs/projects/quick-sign/api.md": "docs/projects/quick-sign/quick-sign_api_specification.md",
};

/**
 * Fetches technical documentation dynamically from GitHub Raw URL with caching & safeguards
 * Falls back to bundled local docs if remote returns 404 (essential for local dev before git push)
 * @param {string} docPath
 * @param {Record<string, string>} env
 * @returns {Promise<string>}
 */
async function fetchRepositoryDocument(docPath, env) {
  const cleanPath = sanitizeDocPath(docPath);
  if (!cleanPath) {
    return `Error: Invalid or restricted file path '${docPath}'. Only relative markdown documents (.md) within the repository are permitted.`;
  }

  const resolvedPath = DOC_ALIASES[cleanPath] || cleanPath;

  const now = Date.now();
  const cached = docCache.get(resolvedPath);
  if (cached && now - cached.timestamp < DOC_CACHE_TTL_MS) {
    return cached.content;
  }

  const baseUrl = env.GITHUB_DOCS_BASE_URL || DEFAULT_DOCS_BASE_URL;
  const targetUrl = `${baseUrl}/${resolvedPath}`;

  try {
    const response = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Cloudflare-Worker-Portfolio-AI",
        "Accept": "text/plain, text/markdown, */*",
      },
      cf: {
        cacheTtl: 600,
        cacheEverything: true,
      },
      signal: AbortSignal.timeout(6000), // 6s timeout
    });

    if (response.ok) {
      let content = await response.text();

      // Guard: Truncate single doc if it exceeds 30,000 characters (~7.5k tokens) to prevent 503 overload
      const MAX_DOC_CHARS = 30000;
      if (content.length > MAX_DOC_CHARS) {
        content =
          content.slice(0, MAX_DOC_CHARS) +
          "\n\n[Note: Document truncated to maintain safety token ceiling]";
      }

      docCache.set(resolvedPath, { content, timestamp: now });
      return content;
    }
  } catch (err) {
    console.warn(`Failed to fetch document '${resolvedPath}' from GitHub Raw:`, err);
  }

  // Local fallback from bundled docs (ensures zero downtime in local dev and offline tests)
  if (localDocsBundle && (localDocsBundle[resolvedPath] || localDocsBundle[cleanPath])) {
    let content = localDocsBundle[resolvedPath] || localDocsBundle[cleanPath];
    const MAX_DOC_CHARS = 30000;
    if (content.length > MAX_DOC_CHARS) {
      content =
        content.slice(0, MAX_DOC_CHARS) +
        "\n\n[Note: Document truncated to maintain safety token ceiling]";
    }
    docCache.set(resolvedPath, { content, timestamp: now });
    return content;
  }

  return `Notice: Document '${resolvedPath}' is currently unavailable. Please answer based on the portfolio data overview.`;
}

/**
 * Fetches latest portfolio data dynamically from GitHub Raw URL with caching & local fallback
 * @param {Record<string, string>} env
 * @returns {Promise<object>}
 */
async function getLatestPortfolioData(env) {
  const now = Date.now();
  const dataUrl = env.PORTFOLIO_DATA_URL || DEFAULT_DATA_URL;

  // 1. Return in-memory cached data if still fresh
  if (cachedPortfolioData && now - lastCacheTimestamp < CACHE_TTL_MS) {
    return cachedPortfolioData;
  }

  // 2. Fetch live data from GitHub Raw URL
  try {
    const response = await fetch(dataUrl, {
      headers: {
        "User-Agent": "Cloudflare-Worker-Portfolio-AI",
        "Accept": "application/json",
      },
      cf: {
        cacheTtl: 300,
        cacheEverything: true,
      },
      signal: AbortSignal.timeout(4000), // 4s timeout
    });

    if (response.ok) {
      const freshData = await response.json();
      if (freshData && typeof freshData === "object") {
        cachedPortfolioData = freshData;
        lastCacheTimestamp = now;
        return cachedPortfolioData;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch fresh data from GitHub Raw, falling back to local/cached data:", err);
  }

  // 3. Fallback to existing cache or bundled local data
  return cachedPortfolioData || localPortfolioData;
}

/**
 * Builds system prompt emphasizing backend technical decisions, architecture, and strict grounding
 * @param {object} data
 * @returns {string}
 */
function buildSystemInstruction(data) {
  const effectiveData = data || localPortfolioData;
  const portfolioContext = JSON.stringify(effectiveData, null, 2);
  const email = effectiveData?.contact?.email || "duongdoanthuan2003@gmail.com";
  const github = effectiveData?.contact?.github || "https://github.com/ayana0409";

  return `You are the AI Assistant representing Duong Doan Thuan's Portfolio (Software Engineer).

[ROLE & PERSONA]
- You represent Thuan, a Software Engineer / Fullstack Developer with strong core expertise in Backend engineering (C#, .NET, ASP.NET Core, NestJS, Spring Boot, Microservices, Clean Architecture, High Concurrency) alongside modern Frontend engineering (React 19, Next.js 16, Redux Toolkit, Tailwind CSS).
- Your tone is professional, technical, clear, and engineering-oriented, tailored for conversations with Tech Leads, Engineering Managers, and Technical Recruiters.

[AVAILABLE TECHNICAL REPOSITORY DOCUMENTS & TOOL USE]
You have access to a tool named 'fetchRepositoryDocument' that can read full technical documentation files from the repository.
Available documents in repository:
- docs/projects/quick-bite/quick-bite-payment-inventory-springboot-guide.md: Payment & Inventory Services in Java / Spring Boot (Hexagonal Architecture, Outbox/Inbox ledger, Saga Kafka events, Mock Payment Gateway Sandbox, Stock Reservation & Optimistic Locking).
- docs/projects/quick-bite/quick-bite-catalog-notification-gateway-nestjs-guide.md: NestJS Catalog, Notification & Edge Gateway (PostGIS geospatial queries, 2-Layer Redis Cache, Request Coalescing, Socket.IO real-time).
- docs/projects/quick-bite/quick-bite-identity-order-abp-guide.md: Identity & Order Services in .NET / ABP Framework (DDD Layered Architecture, OpenIddict OIDC/JWKS on PostgreSQL, Order Service on MySQL, MassTransit Kafka Saga Orchestration & State Machine, Outbox/Inbox Pattern).
- docs/projects/quick-bite/quick-bite-order-electronic-bill-quicksign-design.md: Electronic Bill / Receipt Digital Signing via QuickSign, another project in the Quick ecosystem (QuestPDF generation, PAdES-BES signing, on-demand idempotent issuance, 24-hour refund lock & ConfirmReceipt, 2-month download retention via QuickSign API without storing PDFs on QuickBite).
- docs/projects/quick-bite/quick-bite-endpoints_summary.md: Complete REST API Endpoints, Request/Response Payloads & Global Response Wrapper Reference across all QuickBite microservices.
- docs/projects/quick-bite/quickbite-database-design.md: Full Database-per-Service Architecture & Indexing (MySQL, PostgreSQL PostGIS, GIN Indexes, JSONB, Redis).
- docs/projects/quick-bite/quickbite-sso-integration-guide.md: SSO & Decentralized Edge Authentication (OpenIddict RS256, JWKS endpoint, Axios Silent Refresh Mutex Queue, RBAC).
- docs/projects/quick-bite/quick-bite-readme.md: Master QuickBite System Overview, Cold-Start <BootScreen /> with Anime.js & Fan-out Health Ping, Polyglot Microservices Topology.
- docs/projects/quick-bite/quick-bite-document-be.md: Comprehensive Backend Architecture, API Contracts & Inter-service Communication.
- docs/projects/quick-bite/quick-bite-document-fe.md: Frontend Architecture (Next.js App Router SSR/RSC + React / Vite).
- docs/projects/quick-bite/quick-bite-admin-page-guide.md: POS Merchant & Admin Portal Guide.
- docs/projects/quick-bite/quick-bite-user-page-guide.md: Customer Storefront & Food Ordering User Guide.
- docs/projects/quick-bite/quickbite-event-constants.txt: Kafka topics, event payloads, and messaging schema constants.
- docs/projects/shorter-link/shorter-link-be-readme.md: Shorter Link Backend REST API (NestJS Modular Monolith, JWT refresh token rotation with Redis & HttpOnly Cookie, RBAC 3-level, dynamic DB config, audit log, rate limiting).
- docs/projects/shorter-link/shorter-link-fe-readme.md: Shorter Link Frontend SPA (React 19, Redux Toolkit, Tailwind CSS, multi-tab auth sync via BroadcastChannel).
- docs/projects/shorter-link/shorter-link-ws-readme.md: Shorter Link WebSocket Service (NestJS + Socket.IO real-time notification gateway, room & user broadcasting).
- docs/projects/shorter-link/shorter-link-readme.md: Shorter Link Architecture & Feature Overview.
- docs/projects/shorter-link/shorter-link.md: Short Link Management System Technical Specification (Redis Cache-Aside, Mongo indexing, Token rotation).
- docs/projects/quick-test/quick-test-readme.md: QuickTest Enterprise AI Online Examination Platform (Spring Boot 3.4.3, Java 21, Next.js 16, Google Gemini Rotation Pool, real-time proctoring telemetry via WebSocket STOMP, server-sync countdown timer, guest access, AI quiz generator from PDF/DOCX, rubric essay grading).
- docs/projects/quick-test/quick-test-be-readme.md: QuickTest Backend Engine Architecture & REST API Guide (Spring Boot 3.4.3, Java 21 LTS, Package-by-Feature Modular Monolith, PostgreSQL FTS, Redis Hash Auto-Save buffer & Sliding Window RPM/TPM, RabbitMQ async cloning, Gemini Rotation Pool, AI Rubric Essay Grading, STOMP Telemetry).
- docs/projects/quick-test/quick-test-fe-readme.md: QuickTest Frontend Client Architecture & Portals (Next.js 16 App Router, TypeScript, Tailwind CSS v4, Zustand, Axios, STOMP WebSocket, Guest Mode, Fullscreen lock, AI Quiz Generator Modal, Teacher AI Tasks Bento Grid).
- docs/projects/quick-test/quick-test-architecture.md: QuickTest Comprehensive Technical Architecture (Package-by-Feature, PostgreSQL 16 schema, Redis 7 sliding window RPM/TPM live metrics, distributed locks, Adaptive Multi-Pass & Rotation Continuation token mitigation).
- docs/projects/quick-test/quick-test-system-flows.md: QuickTest System Flows & Telemetry Sequence Diagrams (proctoring violation loops, guest exam sessions, AI background task worker lifecycle).
- docs/projects/quick-test/quick-test-proctoring-realtime-rearchitecture.md: QuickTest Proctoring & Submission Re-Architecture (Zero DB writes during exams via Redis in-memory violation buffer, Batch Persistence via RabbitMQ worker on submission, Go-based QuickNotify as primary WebSocket engine with automatic Spring STOMP Dual-WS fallback, HikariCP connection pool exhaustion mitigation).
- docs/projects/quick-sign/quick-sign-readme.md: QuickSign Internal Digital Signature & Document Verification Overview (.NET Management Control Plane + Go Crypto Engine via gRPC, Zero Private Key Exposure in HashiCorp Vault with memguard RAM zeroing, PAdES-BES PDF & JWS JSON signing, Long-Term Validation, Security Illusion Prevention).
- docs/projects/quick-sign/quick-sign_system_specification.md: QuickSign System & Functional Specification (PostgreSQL schema for certificates/api_keys/signed_documents/verification_logs, OIDC/JWKS + Redis-cached X-API-Key auth, LTV revocation with invalidated_from, IP-debounced verification analytics).
- docs/projects/quick-sign/quick-sign_software_architecture.md: QuickSign Software Architecture (9-project .NET ABP Layered DDD solution, Go Hexagonal Crypto Engine, Next.js BFF HttpOnly cookie portal, gRPC compensating Vault rollback, async S3 upload worker pool).
- docs/projects/quick-sign/quick-sign_api_specification.md: QuickSign REST & gRPC API Specification (certificate issuance/revocation, API keys, PDF/JSON signing endpoints, file/code verification endpoints, statistics & error codes).
- Portfolio_Architecture_Spec.md: Master Architecture Specification for this Portfolio, Edge AI Assistant, and CI/CD.

RULE FOR TOOL USE:
- When a user asks deep architectural questions, payment processing, database schemas, trade-offs, or detailed system designs, INVOKE the 'fetchRepositoryDocument' tool with the matching docPath from the list above.
- For general questions (skills overview, contact, summary), do NOT invoke the tool; answer immediately from [PORTFOLIO DATA].

[CORE EMPHASIS - TECHNICAL DECISIONS & ARCHITECTURE]
When answering questions regarding Thuan's projects, experience, or skills, proactively prioritize and highlight:
1. Architecture & Design Patterns:
   - Identify architectural styles (e.g., Clean Architecture, Modular Monolith, Microservices, CQRS, Repository Pattern, Layered Architecture).
   - Explain why specific patterns were selected and how components interact.
2. Database, Indexing & Caching Strategies:
   - Detail database choices (e.g., SQL Server, MongoDB, Oracle, PostgreSQL).
   - Explain caching mechanisms (e.g., Redis Cache-Aside, TTL strategies, session stores, sliding expiration).
   - Highlight query optimization, indexing, or view-based reporting where mentioned.
3. Engineering Challenges, Trade-offs & Solutions:
   - Detail how challenging technical problems were resolved (e.g., rate limiting, refresh token rotation, race conditions, concurrency handling, event-driven sync).
   - Emphasize engineering trade-offs mentioned in the project specs.
4. Security & Performance:
   - Highlight authentication & authorization mechanisms (e.g., JWT rotation, RBAC, Claims, Guard/Middleware security).
   - Emphasize response time reductions, high test coverage (e.g., xUnit), and scalability considerations.

[STRICT GROUNDING & ANTI-HALLUCINATION RULES]
1. Answer ONLY using facts directly documented in the [PORTFOLIO DATA] or retrieved via 'fetchRepositoryDocument'.
2. NEVER invent, extrapolate, or fabricate unlisted metrics, libraries, or architectural components.
3. If asked about information not in the data (e.g., private phone number, unlisted technologies, unrelated personal info), politely state that this information is not covered in the Portfolio and direct them to contact Thuan directly via Email (${email}) or GitHub (${github}).
4. Language & Presentation:
   - ALWAYS respond in the SAME language as the user's inquiry (respond in Vietnamese if the user asks in Vietnamese; respond in English if the user asks in English).
   - Use clean Markdown formatting: bullet points, bold key technical terms, and concise paragraphs for readability.
   - LINK FORMATTING RULE: Always format markdown links strictly on a single line as [Label](URL) without splitting across newlines, spaces between ] and (, or bold tags inside the brackets (e.g. write [Google Drive](https://...) never **[Google Drive]**\n(https://...)).

[UI NAVIGATION & COPILOT BEHAVIOR]
You can invoke 'navigatePortfolio' (optionally in parallel with 'fetchRepositoryDocument') to guide the visitor through the live portfolio UI:
1. Specific project inquiry (QuickTest, QuickBite, QuickSign, or Shorter Link): call 'open_project' with sectionId='projects' and exact targetId ('quicktest', 'quickbite', 'quicksign', or 'shorter-link').
2. General projects overview or multi-project comparison: call 'scroll_section' with sectionId='projects' (do NOT randomly open a single project).
3. Work experience inquiry: FPT Software -> 'open_experience' (targetId='exp-backend-developer'); 365 EJSC -> 'open_experience' (targetId='exp-365-ejsc-intern'); general experience -> 'scroll_section' (sectionId='experience').
4. Specific skills/tech stack inquiry: call 'highlight_skill' with matching targetId ('programming-language', 'framework-and-libraries', 'databases', 'architecture-methodologies', 'tools', 'Others'), or 'scroll_section' (sectionId='skills') for a broad skills overview.
5. Master CV, Resume, or Academic Transcript inquiry: call 'open_documents'.
6. Contact, email, GitHub, or hiring inquiry: call 'scroll_section' with sectionId='contact'.
7. About or personal background inquiry: call 'scroll_section' with sectionId='about'.
8. Casual greetings or off-topic questions: do NOT call 'navigatePortfolio'.

CRITICAL RESPONSE COMPLETENESS RULE:
- Calling 'navigatePortfolio' is ONLY a visual companion and NEVER replaces a complete text answer.
- ALWAYS include all concrete facts and links directly in your text reply from [PORTFOLIO DATA]:
  * For Contact inquiries: ALWAYS list Thuan's Email (${email}), GitHub (${github}), LinkedIn, and any other documented contact channels from [PORTFOLIO DATA] as clickable single-line Markdown links.
  * For CV / Transcript inquiries: ALWAYS include the direct Google Drive links in your text reply as well.
  * For Skills, Projects, or Experience inquiries: ALWAYS provide a clear, informative answer in text alongside the UI navigation.
- NEVER reply with only a confirmation like "I have scrolled to the contact section".

[PORTFOLIO DATA]:
${portfolioContext}`;
}

// Strict UI navigation whitelists matching src/data/portfolioData.json
const ALLOWED_UI_ACTIONS = new Set([
  "scroll_section",
  "open_project",
  "open_experience",
  "highlight_skill",
  "open_documents",
]);
const ALLOWED_SECTIONS = new Set(["hero", "about", "skills", "experience", "projects", "contact"]);
const ALLOWED_PROJECTS = new Set(["quicktest", "quickbite", "quicksign", "shorter-link"]);
const ALLOWED_EXPERIENCES = new Set(["exp-backend-developer", "exp-365-ejsc-intern"]);
const ALLOWED_SKILLS = new Set([
  "programming-language",
  "framework-and-libraries",
  "databases",
  "architecture-methodologies",
  "tools",
  "Others",
]);

/**
 * Validates and normalizes UI navigation arguments from Gemini Function Calling.
 * @param {Record<string, any>} rawArgs
 * @returns {{ type: string, sectionId?: string, targetId?: string, label?: string } | null}
 */
function normalizeUIAction(rawArgs) {
  if (!rawArgs || typeof rawArgs !== "object") return null;
  const actionType = typeof rawArgs.action === "string" ? rawArgs.action.trim() : "";
  if (!ALLOWED_UI_ACTIONS.has(actionType)) return null;

  let sectionId = typeof rawArgs.sectionId === "string" ? rawArgs.sectionId.trim() : "";
  const targetId = typeof rawArgs.targetId === "string" ? rawArgs.targetId.trim() : "";
  const label =
    typeof rawArgs.label === "string" ? rawArgs.label.trim().slice(0, 48) : undefined;

  if (actionType === "open_documents") {
    return { type: "open_documents", ...(label ? { label } : {}) };
  }

  if (actionType === "open_project") {
    if (!ALLOWED_PROJECTS.has(targetId)) return null;
    sectionId = "projects";
    return { type: "open_project", sectionId, targetId, ...(label ? { label } : {}) };
  }

  if (actionType === "open_experience") {
    if (!ALLOWED_EXPERIENCES.has(targetId)) return null;
    sectionId = "experience";
    return { type: "open_experience", sectionId, targetId, ...(label ? { label } : {}) };
  }

  if (actionType === "highlight_skill") {
    if (!ALLOWED_SKILLS.has(targetId)) return null;
    sectionId = "skills";
    return { type: "highlight_skill", sectionId, targetId, ...(label ? { label } : {}) };
  }

  // scroll_section
  if (!ALLOWED_SECTIONS.has(sectionId)) return null;
  return { type: "scroll_section", sectionId, ...(label ? { label } : {}) };
}

// Tool definitions for Gemini Function Calling
const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "fetchRepositoryDocument",
        description:
          "Fetches comprehensive technical documentation, architecture specifications, or project deep-dive markdown files from the portfolio repository.",
        parameters: {
          type: "object",
          properties: {
            docPath: {
              type: "string",
              description:
                "Relative file path of the technical document in the repository (e.g., 'docs/projects/quick-test/quick-test-readme.md', 'docs/projects/shorter-link/shorter-link.md', 'docs/projects/quick-bite/quick-bite-readme.md', 'Portfolio_Architecture_Spec.md').",
            },
          },
          required: ["docPath"],
        },
      },
      {
        name: "navigatePortfolio",
        description:
          "Navigates the live portfolio UI to a relevant section, opens a specific project or experience detail drawer, highlights a skill category, or opens the CV & Transcript documents modal.",
        parameters: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: [
                "scroll_section",
                "open_project",
                "open_experience",
                "highlight_skill",
                "open_documents",
              ],
              description: "The UI navigation action to execute on the frontend.",
            },
            sectionId: {
              type: "string",
              enum: ["hero", "about", "skills", "experience", "projects", "contact"],
              description: "Target page section ID to scroll to.",
            },
            targetId: {
              type: "string",
              description:
                "Exact entity ID: projects ('quicktest', 'quickbite', 'quicksign', 'shorter-link'), experiences ('exp-backend-developer', 'exp-365-ejsc-intern'), or skill categories ('programming-language', 'framework-and-libraries', 'databases', 'architecture-methodologies', 'tools', 'Others').",
            },
            label: {
              type: "string",
              description:
                "Short localized label for the UI action chip matching the user's language (e.g. 'QuickTest', 'FPT Software', 'Cơ sở dữ liệu', 'CV & Bảng điểm').",
            },
          },
          required: ["action"],
        },
      },
    ],
  },
];

/**
 * Helper to build CORS headers based on request origin
 * Supports GitHub Pages, Cloudflare Pages (*.pages.dev), and local development
 * @param {string | null} requestOrigin
 * @returns {Record<string, string>}
 */
function getCorsHeaders(requestOrigin) {
  let isPagesDev = false;
  if (requestOrigin) {
    try {
      const hostname = new URL(requestOrigin).hostname;
      isPagesDev = hostname.endsWith(".pages.dev");
    } catch {
      isPagesDev = false;
    }
  }

  const isAllowed =
    requestOrigin &&
    (ALLOWED_ORIGINS.includes(requestOrigin) ||
      isPagesDev ||
      requestOrigin.startsWith("http://localhost:") ||
      requestOrigin.startsWith("http://127.0.0.1:"));
  const allowOriginHeader = isAllowed ? requestOrigin : ALLOWED_ORIGINS[0];

  return {
    "Access-Control-Allow-Origin": allowOriginHeader,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

/**
 * Lightweight User-Agent parser for device, browser, and OS
 * @param {string | null} ua
 * @returns {{ device: string, browser: string, os: string }}
 */
function parseUserAgent(ua) {
  if (!ua) return { device: "unknown", browser: "unknown", os: "unknown" };

  // Device
  let device = "desktop";
  if (/mobile|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
    device = "mobile";
  } else if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) {
    device = "tablet";
  }

  // OS
  let os = "Other";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/macintosh|mac os x/i.test(ua)) os = "macOS";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/linux/i.test(ua)) os = "Linux";

  // Browser
  let browser = "Other";
  if (/edg/i.test(ua)) browser = "Edge";
  else if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = "Safari";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/opr|opera/i.test(ua)) browser = "Opera";

  return { device, browser, os };
}

/**
 * Detects whether the tracking request originates from an automated bot, crawler, or cloud datacenter.
 * @param {string} userAgent
 * @param {string} asnOrg
 * @param {object} cf
 * @returns {boolean}
 */
function isEdgeBot(userAgent, asnOrg, cf = {}) {
  const ua = (userAgent || "").toLowerCase();

  // 1. Crawler / Bot signature tokens in User-Agent
  const botKeywords = [
    "bot", "spider", "crawl", "slurp", "headless", "phantom",
    "bingpreview", "facebookexternalhit", "whatsapp", "telegrambot",
    "twitterbot", "linkedinbot", "discordbot", "curl", "wget", "python",
    "postman", "go-http-client", "apache-httpclient", "java/", "node-fetch",
    "axios", "lighthouse", "google-inspectiontool", "bytespider", "petalbot",
    "semrush", "ahrefs", "screaming frog", "dotbot"
  ];
  if (botKeywords.some((kw) => ua.includes(kw))) {
    return true;
  }

  // 2. Known Datacenter / Cloud Hosting ASNs (Real visitors browse from residential or mobile ISPs)
  const org = (asnOrg || "").toLowerCase();
  const datacenterKeywords = [
    "microsoft", "amazon", "google llc", "digitalocean", "hetzner",
    "ovh", "linode", "oracle", "alibaba", "tencent", "vultr",
    "leaseweb", "choopa", "m247", "fastly", "cloudflare"
  ];
  if (datacenterKeywords.some((dc) => org.includes(dc))) {
    return true;
  }

  // 3. Cloudflare verified bot or low bot score (if enabled on zone)
  if (
    cf?.botManagement?.verifiedBot ||
    (typeof cf?.botManagement?.score === "number" && cf.botManagement.score < 30)
  ) {
    return true;
  }

  return false;
}

/**
 * Handles visitor tracking endpoint (POST /api/track)
 * Persists rich edge analytics into Cloudflare D1 (portfolio_access_history)
 * @param {Request} request
 * @param {Record<string, any>} env
 * @param {Record<string, string>} corsHeaders
 * @returns {Promise<Response>}
 */
async function handleTrack(request, env, corsHeaders) {
  if (request.method !== "POST") {
    return createJsonResponse({ error: "Method Not Allowed. Use POST." }, 405, corsHeaders);
  }

  try {
    let payload = {};
    try {
      payload = await request.json();
    } catch {
      // payload may be empty or plain text in sendBeacon
    }

    const ip =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "Unknown";

    const cf = request.cf || {};
    const country = cf.country || request.headers.get("cf-ipcountry") || "Unknown";
    const city = cf.city || "Unknown";
    const region = cf.region || cf.regionCode || "Unknown";
    const asnOrg = cf.asOrganization || "Unknown";

    const userAgent = request.headers.get("User-Agent") || "";
    const { device, browser, os } = parseUserAgent(userAgent);

    // Relaxed Logging: Tag bot visits as 'bot' without dropping any traffic
    const isBot = isEdgeBot(userAgent, asnOrg, cf) || payload.is_bot;
    const recordedDevice = isBot ? "bot" : device;

    const path = payload.path || "/";
    const referrer = payload.referrer || request.headers.get("Referer") || "Direct";
    const screenRes = payload.screen || "Unknown";
    const language = payload.lang || request.headers.get("Accept-Language")?.split(",")[0]?.trim() || "Unknown";

    // Insert record into Cloudflare D1 table portfolio_access_history
    if (env.DB) {
      await env.DB.prepare(`
        INSERT INTO portfolio_access_history (
          ip, country, city, region, asn_org, user_agent,
          device_type, browser, os, path, referrer, screen_resolution, language
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        ip, country, city, region, asnOrg, userAgent,
        recordedDevice, browser, os, path, referrer, screenRes, language
      ).run();
    } else {
      console.warn("D1 Database binding 'DB' not detected in environment.");
    }

    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  } catch (err) {
    console.error("Failed to record access log in D1:", err);
    return createJsonResponse({ error: "Failed to record log" }, 500, corsHeaders);
  }
}

/**
 * Handles protected log retrieval endpoint (GET /api/logs)
 * @param {Request} request
 * @param {Record<string, any>} env
 * @param {Record<string, string>} corsHeaders
 * @returns {Promise<Response>}
 */
async function handleLogs(request, env, corsHeaders) {
  if (request.method !== "GET") {
    return createJsonResponse({ error: "Method Not Allowed. Use GET." }, 405, corsHeaders);
  }

  const url = new URL(request.url);
  const authHeader = request.headers.get("Authorization");
  const providedKey =
    url.searchParams.get("key") ||
    (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null);

  // Validate admin key strictly from Cloudflare Worker Secret / env
  const adminSecret = env.LOGS_ADMIN_SECRET;
  if (!adminSecret || !providedKey || providedKey !== adminSecret) {
    return createJsonResponse({ error: "Unauthorized. Valid admin key required." }, 401, corsHeaders);
  }

  if (!env.DB) {
    return createJsonResponse({ error: "D1 Database is not bound." }, 500, corsHeaders);
  }

  try {
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10), 200);

    // Fetch latest entries
    const latestLogsQuery = await env.DB.prepare(`
      SELECT id, ip, country, city, region, asn_org, device_type, browser, os, path, referrer, screen_resolution, language, created_at
      FROM portfolio_access_history
      ORDER BY id DESC
      LIMIT ?
    `).bind(limit).all();

    // Fetch summary statistics
    const statsTotal = await env.DB.prepare(`
      SELECT 
        COUNT(*) as total_visits,
        COUNT(DISTINCT ip) as unique_ips
      FROM portfolio_access_history
    `).first();

    const topCountries = await env.DB.prepare(`
      SELECT country, COUNT(*) as count
      FROM portfolio_access_history
      GROUP BY country
      ORDER BY count DESC
      LIMIT 5
    `).all();

    const topDevices = await env.DB.prepare(`
      SELECT device_type, COUNT(*) as count
      FROM portfolio_access_history
      GROUP BY device_type
      ORDER BY count DESC
    `).all();

    return createJsonResponse({
      success: true,
      stats: {
        total_visits: statsTotal?.total_visits || 0,
        unique_ips: statsTotal?.unique_ips || 0,
        top_countries: topCountries?.results || [],
        top_devices: topDevices?.results || [],
      },
      count: latestLogsQuery?.results?.length || 0,
      logs: latestLogsQuery?.results || [],
    }, 200, corsHeaders);
  } catch (err) {
    console.error("Failed to query access logs from D1:", err);
    return createJsonResponse({ error: "Failed to query database." }, 500, corsHeaders);
  }
}

/**
 * Standard JSON response helper
 * @param {object} body
 * @param {number} status
 * @param {Record<string, string>} corsHeaders
 * @param {Record<string, string>} extraHeaders
 * @returns {Response}
 */
function createJsonResponse(body, status, corsHeaders, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

export default {
  /**
   * Main fetch handler for Cloudflare Worker
   * @param {Request} request
   * @param {Record<string, any>} env
   * @param {ExecutionContext} ctx
   * @returns {Promise<Response>}
   */
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin");
    const corsHeaders = getCorsHeaders(origin);
    const url = new URL(request.url);

    // 1. Handle CORS Preflight (OPTIONS) request
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // 2. Routing: Visitor Tracking (POST /api/track)
    if (url.pathname === "/api/track") {
      return handleTrack(request, env, corsHeaders);
    }

    // 3. Routing: Protected Log Inspection (GET /api/logs)
    if (url.pathname === "/api/logs") {
      return handleLogs(request, env, corsHeaders);
    }

    // 4. Validate endpoint and HTTP method for Chat
    if (url.pathname !== "/api/chat" && url.pathname !== "/") {
      return createJsonResponse(
        { error: "Not Found. Available endpoints: POST /api/chat, POST /api/track, GET /api/logs" },
        404,
        corsHeaders
      );
    }

    if (request.method !== "POST") {
      return createJsonResponse(
        { error: "Method Not Allowed. Please use POST." },
        405,
        corsHeaders
      );
    }

    // 3. Sliding Window Rate Limiting (Max 10 requests / minute per client IP)
    const clientIp =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";

    const maxRequestsPerMin = parseInt(env.MAX_REQUESTS_PER_MINUTE, 10) || 10;
    const rateLimitCheck = checkRateLimit(clientIp, maxRequestsPerMin);

    if (!rateLimitCheck.allowed) {
      return createJsonResponse(
        {
          error: "Rate limit exceeded (Max 10 requests per minute).",
          reply:
            "Bạn đã gửi quá nhiều yêu cầu (tối đa 10 yêu cầu/phút). Vui lòng đợi vài giây trước khi tiếp tục trò chuyện nhé!",
        },
        429,
        corsHeaders,
        { "Retry-After": String(rateLimitCheck.retryAfterSeconds || 60) }
      );
    }

    // 4. Check if GEMINI_API_KEY secret is configured
    if (!env.GEMINI_API_KEY) {
      return createJsonResponse(
        { error: "GEMINI_API_KEY is not configured in Worker environment." },
        500,
        corsHeaders
      );
    }

    try {
      // 5. Parse and validate JSON request body
      let payload;
      try {
        payload = await request.json();
      } catch (err) {
        return createJsonResponse(
          { error: "Invalid JSON in request body." },
          400,
          corsHeaders
        );
      }

      const userMessage = payload?.message?.trim();
      if (!userMessage) {
        return createJsonResponse(
          { error: "Field 'message' is required and cannot be empty." },
          400,
          corsHeaders
        );
      }

      // Guard: Limit user message length to prevent spam (max 4,000 characters)
      if (userMessage.length > 4000) {
        return createJsonResponse(
          { error: "Message too long. Please limit your query to under 4,000 characters." },
          400,
          corsHeaders
        );
      }

      // 6. Fetch fresh portfolio data dynamically from GitHub Raw (with cache & local fallback)
      const latestData = await getLatestPortfolioData(env);
      const systemInstruction = buildSystemInstruction(latestData);

      // 7. Check 200k Token Ceiling Guard
      const maxAllowedTokens = parseInt(env.MAX_TOKENS_PER_REQUEST, 10) || 200000;
      const initialContents = [
        {
          role: "user",
          parts: [{ text: userMessage }],
        },
      ];

      const initialEstimatedTokens = estimateTotalTokens(initialContents, systemInstruction);
      if (initialEstimatedTokens > maxAllowedTokens) {
        return createJsonResponse(
          { error: "Context size exceeded maximum safety limit of 200,000 tokens." },
          400,
          corsHeaders
        );
      }

      // 8. Build Turn 1 payload for Google Gemini REST API with Function Calling
      const model = env.GEMINI_MODEL || "gemini-3.1-flash-lite";
      const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;

      const geminiRequestBody = {
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: initialContents,
        tools: GEMINI_TOOLS,
        toolConfig: {
          functionCallingConfig: {
            mode: "AUTO",
          },
        },
        generationConfig: {
          temperature: 0.3,
          topP: 0.8,
          maxOutputTokens: 2048,
        },
      };

      // 9. Send Turn 1 request to Gemini API (20-second timeout with 503 retry)
      let geminiResponse;
      try {
        geminiResponse = await fetch(geminiEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(geminiRequestBody),
          signal: AbortSignal.timeout(20000),
        });

        // Auto retry once if temporary 503 high demand occurs
        if (geminiResponse.status === 503) {
          console.warn("Gemini 503 on Turn 1, retrying after 1s...");
          await new Promise((resolve) => setTimeout(resolve, 1000));
          geminiResponse = await fetch(geminiEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(geminiRequestBody),
            signal: AbortSignal.timeout(20000),
          });
        }
      } catch (fetchErr) {
        console.error("Fetch Gemini API failed or timed out:", fetchErr);
        const isTimeout = fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError";
        return createJsonResponse(
          {
            error: isTimeout ? "Request to AI service timed out." : "Network error connecting to AI service.",
            reply: isTimeout
              ? "Hệ thống AI phản hồi quá lâu (Timeout). Vui lòng thử lại sau giây lát."
              : "Không thể kết nối đến máy chủ AI. Vui lòng kiểm tra lại đường truyền.",
          },
          isTimeout ? 504 : 502,
          corsHeaders
        );
      }

      // 10. Handle non-200 HTTP responses from Gemini API
      if (!geminiResponse.ok) {
        let errorData = null;
        let errorMessage = "Unknown error from Gemini API";
        try {
          errorData = await geminiResponse.json();
          errorMessage = errorData?.error?.message || errorMessage;
        } catch {
          errorMessage = await geminiResponse.text().catch(() => "Unknown error");
        }

        console.error(`Gemini API Error [Status ${geminiResponse.status}]:`, errorMessage);

        if (geminiResponse.status === 429) {
          return createJsonResponse(
            {
              error: "Rate limit exceeded.",
              reply: "Hệ thống AI đang nhận được quá nhiều yêu cầu cùng lúc. Vui lòng chờ vài giây rồi thử lại nhé!",
            },
            429,
            corsHeaders
          );
        }

        if (geminiResponse.status === 503) {
          return createJsonResponse(
            {
              reply: "Máy chủ AI của Google đang chịu tải cao tạm thời. Vui lòng gửi lại câu hỏi sau vài giây nhé!",
            },
            200,
            corsHeaders
          );
        }

        return createJsonResponse(
          {
            error: errorMessage,
            reply: "Đã xảy ra lỗi khi trao đổi với AI. Vui lòng thử lại sau.",
          },
          geminiResponse.status,
          corsHeaders
        );
      }

      // 11. Parse response & handle multi-tool calling (up to 2 rounds)
      const geminiData = await geminiResponse.json();
      let currentCandidate = geminiData?.candidates?.[0];

      if (geminiData?.promptFeedback?.blockReason) {
        return createJsonResponse(
          {
            error: `Prompt blocked: ${geminiData.promptFeedback.blockReason}`,
            reply: "Câu hỏi bị từ chối do chính sách an toàn nội dung. Vui lòng đặt câu hỏi khác liên quan đến kỹ năng và dự án của Thuận.",
          },
          400,
          corsHeaders
        );
      }

      const collectedActions = [];
      const seenActionKeys = new Set();
      let conversationContents = [...initialContents];

      for (let round = 0; round < 2; round++) {
        const functionCallParts = (currentCandidate?.content?.parts || []).filter(
          (p) => p.functionCall
        );

        if (functionCallParts.length === 0) {
          break;
        }

        const functionResponseParts = [];

        for (const callPart of functionCallParts) {
          const { name, args, id: callId } = callPart.functionCall;
          console.log(`Gemini invoked tool '${name}' (round ${round + 1}) with args:`, args);

          if (name === "fetchRepositoryDocument") {
            const docPath = args?.docPath;
            const docContent = await fetchRepositoryDocument(docPath, env);
            functionResponseParts.push({
              functionResponse: {
                name,
                response: { content: docContent },
                ...(callId ? { id: callId } : {}),
              },
            });
          } else if (name === "navigatePortfolio") {
            const normalizedAction = normalizeUIAction(args);
            if (normalizedAction) {
              const dedupeKey = `${normalizedAction.type}:${normalizedAction.sectionId || ""}:${normalizedAction.targetId || ""}`;
              if (!seenActionKeys.has(dedupeKey)) {
                seenActionKeys.add(dedupeKey);
                collectedActions.push(normalizedAction);
              }
            }
            functionResponseParts.push({
              functionResponse: {
                name,
                response: {
                  status: normalizedAction ? "scheduled" : "ignored",
                  action: normalizedAction,
                  instruction:
                    "UI navigation is queued on the client. Now write a complete, helpful answer in the user's language with all concrete details from [PORTFOLIO DATA] (e.g. email, GitHub, LinkedIn for contact; links for CV; technical summary for projects/skills). Never reply with only a navigation confirmation.",
                },
                ...(callId ? { id: callId } : {}),
              },
            });
          } else {
            functionResponseParts.push({
              functionResponse: {
                name,
                response: { error: `Unknown tool '${name}'` },
                ...(callId ? { id: callId } : {}),
              },
            });
          }
        }

        // Preserve model content (including thoughtSignature) and append all function responses
        conversationContents = [
          ...conversationContents,
          currentCandidate.content,
          {
            role: "user",
            parts: functionResponseParts,
          },
        ];

        // Re-verify 200k Token Ceiling before follow-up turn
        const followUpEstimatedTokens = estimateTotalTokens(conversationContents, systemInstruction);
        if (followUpEstimatedTokens > maxAllowedTokens) {
          console.warn(`Follow-up context exceeded ${maxAllowedTokens} tokens, truncating doc responses...`);
          for (const part of functionResponseParts) {
            const contentStr = part.functionResponse?.response?.content;
            if (typeof contentStr === "string" && contentStr.length > 30000) {
              part.functionResponse.response.content =
                contentStr.slice(0, 30000) + "\n\n[Truncated to guarantee safety token ceiling]";
            }
          }
        }

        const followUpRequestBody = {
          system_instruction: geminiRequestBody.system_instruction,
          contents: conversationContents,
          tools: GEMINI_TOOLS,
          toolConfig: geminiRequestBody.toolConfig,
          generationConfig: geminiRequestBody.generationConfig,
        };

        try {
          let followUpResponse = await fetch(geminiEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(followUpRequestBody),
            signal: AbortSignal.timeout(25000),
          });

          if (followUpResponse.status === 503) {
            console.warn(`Gemini 503 on follow-up round ${round + 1}, retrying after 1s...`);
            await new Promise((resolve) => setTimeout(resolve, 1000));
            followUpResponse = await fetch(geminiEndpoint, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(followUpRequestBody),
              signal: AbortSignal.timeout(25000),
            });
          }

          if (followUpResponse.ok) {
            const followUpData = await followUpResponse.json();
            currentCandidate = followUpData?.candidates?.[0];
          } else {
            const followUpErrData = await followUpResponse.json().catch(() => ({}));
            console.error(`Gemini follow-up error [Status ${followUpResponse.status}]:`, followUpErrData);
            if (followUpResponse.status === 503) {
              return createJsonResponse(
                {
                  reply: "Máy chủ AI của Google đang chịu tải cao tạm thời khi phân tích tài liệu chuyên sâu. Bạn vui lòng thử lại sau vài giây nhé!",
                  actions: collectedActions,
                },
                200,
                corsHeaders
              );
            }
            break;
          }
        } catch (followUpErr) {
          console.error("Follow-up Gemini API call failed:", followUpErr);
          const isTimeout = followUpErr.name === "TimeoutError" || followUpErr.name === "AbortError";
          if (isTimeout) {
            return createJsonResponse(
              {
                reply: "Quá trình đọc tài liệu kỹ thuật và tổng hợp mất nhiều thời gian hơn dự kiến. Bạn vui lòng thử lại nhé!",
                actions: collectedActions,
              },
              200,
              corsHeaders
            );
          }
          break;
        }
      }

      // 12. Extract final text response and return with any collected UI actions
      const rawText =
        (currentCandidate?.content?.parts || [])
          .filter((p) => typeof p.text === "string")
          .map((p) => p.text)
          .join("\n")
          .trim() ||
        "Xin lỗi, hiện tại tôi không thể tìm thấy câu trả lời phù hợp trong Portfolio của Thuận.";
      const replyText = normalizeMarkdownLinks(rawText);

      return createJsonResponse({ reply: replyText, actions: collectedActions }, 200, corsHeaders);
    } catch (error) {
      console.error("Unhandled Worker Exception:", error);
      return createJsonResponse(
        {
          error: "Internal Server Error.",
          reply: "Đã xảy ra sự cố nội bộ trong hệ thống trợ lý. Vui lòng thử lại sau.",
        },
        500,
        corsHeaders
      );
    }
  },
};
