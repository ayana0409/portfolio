import React, { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

const AUTO_NAV_STORAGE_KEY = 'portfolio_ai_auto_nav'

/**
 * Resolves a concise, localized label for a UI navigation Action Chip.
 */
function getActionChipLabel(action, isEn) {
  if (!action) return ''
  if (action.label && typeof action.label === 'string') {
    return action.label
  }

  const projectNames = {
    quicktest: 'QuickTest',
    quickbite: 'QuickBite',
    'shorter-link': 'Shorter Link',
  }
  const experienceNames = {
    'exp-backend-developer': 'FPT Software',
    'exp-365-ejsc-intern': '365 EJSC',
  }
  const skillNames = {
    'programming-language': isEn ? 'Languages' : 'Ngôn ngữ',
    'framework-and-libraries': isEn ? 'Frameworks' : 'Frameworks',
    databases: isEn ? 'Databases' : 'Cơ sở dữ liệu',
    'architecture-methodologies': isEn ? 'Architecture' : 'Kiến trúc',
    tools: isEn ? 'Tools' : 'Công cụ',
    Others: isEn ? 'Other Skills' : 'Kỹ năng khác',
  }
  const sectionNames = {
    hero: isEn ? 'Top' : 'Đầu trang',
    about: isEn ? 'About' : 'Giới thiệu',
    skills: isEn ? 'Skills' : 'Kỹ năng',
    experience: isEn ? 'Experience' : 'Kinh nghiệm',
    projects: isEn ? 'Projects' : 'Dự án',
    contact: isEn ? 'Contact' : 'Liên hệ',
  }

  switch (action.type) {
    case 'open_project':
      return projectNames[action.targetId] || (isEn ? 'Open Project' : 'Mở dự án')
    case 'open_experience':
      return experienceNames[action.targetId] || (isEn ? 'Open Experience' : 'Mở kinh nghiệm')
    case 'highlight_skill':
      return skillNames[action.targetId] || (isEn ? 'View Skills' : 'Xem kỹ năng')
    case 'open_documents':
      return isEn ? 'CV & Transcript' : 'CV & Bảng điểm'
    case 'scroll_section':
    default:
      return sectionNames[action.sectionId] || (isEn ? 'Go to section' : 'Đi tới mục')
  }
}

/**
 * Normalizes Markdown text from AI responses before rendering.
 */
function normalizeMarkdownText(raw) {
  if (!raw || typeof raw !== 'string') return ''
  let text = raw
  text = text.replace(/\*\*\[([^\]]+)\]\s*(\r?\n\s*)?\(([^\s)]+)\)\*\*/g, '[$1]($3)')
  text = text.replace(/\*\*\[([^\]]+)\]\*\*\s*(\r?\n\s*)?\(([^\s)]+)\)/g, '[$1]($3)')
  text = text.replace(/\[\*\*([^\]]+)\*\*\]\s*(\r?\n\s*)?\(([^\s)]+)\)/g, '[$1]($3)')
  text = text.replace(/\[([^\]]+)\]\s*\r?\n\s*\(([^\s)]+)\)/g, '[$1]($2)')
  text = text.replace(/\[([^\]]+)\]\s+\(([^\s)]+)\)/g, '[$1]($2)')
  return text
}

/**
 * TypewriterMessage Component
 *
 * Streams AI replies progressively with click-to-complete support.
 */
function TypewriterMessage({ text, onFinish, onTick, renderFormattedText }) {
  const normalizedText = normalizeMarkdownText(text)
  const [displayedLength, setDisplayedLength] = useState(1)
  const isFinishedRef = useRef(false)

  useEffect(() => {
    isFinishedRef.current = false
    setDisplayedLength(1)

    const fullLength = normalizedText.length
    if (fullLength <= 1) {
      onFinish?.()
      return
    }

    const targetDuration = Math.min(2200, Math.max(600, fullLength * 7))
    const intervalMs = 20
    const totalTicks = Math.max(1, targetDuration / intervalMs)
    const step = Math.max(1, Math.ceil(fullLength / totalTicks))

    let current = 1
    const timer = setInterval(() => {
      current = Math.min(fullLength, current + step)
      setDisplayedLength(current)
      onTick?.()

      if (current >= fullLength) {
        clearInterval(timer)
        if (!isFinishedRef.current) {
          isFinishedRef.current = true
          onFinish?.()
        }
      }
    }, intervalMs)

    return () => clearInterval(timer)
  }, [normalizedText])

  const isStillTyping = displayedLength < normalizedText.length
  const rawDisplayedText = normalizedText.slice(0, displayedLength)

  const displayedText = isStillTyping
    ? rawDisplayedText.replace(/\[([^\]]+)\]\s*\([^)]*$/, '$1')
    : rawDisplayedText

  const handleSkip = () => {
    if (isStillTyping) {
      setDisplayedLength(normalizedText.length)
      if (!isFinishedRef.current) {
        isFinishedRef.current = true
        onFinish?.()
      }
    }
  }

  return (
    <div
      onClick={handleSkip}
      className={isStillTyping ? 'cursor-pointer select-text' : undefined}
      title={isStillTyping ? 'Click to show full text immediately' : undefined}
    >
      {renderFormattedText(displayedText, isStillTyping)}
    </div>
  )
}

/**
 * ChatBot Component (Quiet Monochrome Floating AI Assistant)
 *
 * Restyled strictly into the SpaceX Obsidian Monochrome system:
 * - Zero emojis, zero pulsing dots, zero sky-blue links
 * - Preserves full Cloudflare Worker + Gemini integration and markdown parsing
 */
export default function ChatBot() {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const {
    activeDrawer,
    isDesktop,
    isDocumentsOpen,
    isLightboxOpen,
    isChatOpen: isOpen,
    setIsChatOpen: setIsOpen,
    dispatchAIAction,
  } = usePortfolioUI()

  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [autoNavigate, setAutoNavigate] = useState(() => {
    if (typeof window === 'undefined') return true
    try {
      const saved = window.localStorage.getItem(AUTO_NAV_STORAGE_KEY)
      return saved === null ? true : saved === 'true'
    } catch {
      return true
    }
  })
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: isEn
        ? "Hello. I am the AI assistant for Duong Doan Thuan's portfolio. Ask anything about his skills, backend experience, or projects."
        : 'Xin chào. Tôi là trợ lý AI cho Portfolio của Dương Đoàn Thuận. Bạn có thể hỏi về kỹ năng, kinh nghiệm backend hoặc các dự án của Thuận.',
      isTyping: false,
    },
  ])

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const suggestions = isEn
    ? [
        'Where can I download Master CV and Transcript?',
        "What are Thuan's core skills?",
        'Tell me about his experience at FPT',
        'What key projects has he built?',
      ]
    : [
        'Làm sao để tải Master CV và Bảng điểm?',
        'Thuận có những kỹ năng chính nào?',
        'Kinh nghiệm làm việc tại FPT Software?',
        'Các dự án tiêu biểu của Thuận?',
      ]

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen, isLoading])

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150)
    }
  }, [isOpen])

  const handleSendMessage = async (customText = null) => {
    const textToSend =
      typeof customText === 'string' ? customText.trim() : inputMessage.trim()
    if (!textToSend || isLoading) return

    const newUserMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
    }

    setMessages((prev) => [...prev, newUserMsg])
    setInputMessage('')
    setIsLoading(true)

    const API_ENDPOINT =
      import.meta.env.VITE_API_CHAT_URL ||
      'https://portfolio-gemini-worker.ayana0409-porfolio.workers.dev/api/chat'

    const fetchChatResponse = async (attempt = 1) => {
      try {
        const response = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: textToSend }),
        })

        const data = await response.json().catch(() => ({}))

        if (!response.ok) {
          if (
            attempt === 1 &&
            (response.status === 400 || response.status === 429 || response.status >= 500)
          ) {
            await new Promise((res) => setTimeout(res, 1200))
            return fetchChatResponse(2)
          }
          throw new Error(
            data.reply ||
              data.error ||
              (isEn ? 'Failed to connect to AI assistant' : 'Không thể kết nối đến trợ lý AI')
          )
        }

        return data
      } catch (err) {
        if (attempt === 1) {
          await new Promise((res) => setTimeout(res, 1200))
          return fetchChatResponse(2)
        }
        throw err
      }
    }

    try {
      const data = await fetchChatResponse(1)
      const rawReply =
        data.reply || (isEn ? 'No response received.' : 'Không nhận được phản hồi.')
      const aiReply = normalizeMarkdownText(rawReply)
      const actions = Array.isArray(data.actions) ? data.actions : []

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: aiReply,
          actions,
          isTyping: true,
        },
      ])

      if (autoNavigate && actions.length > 0) {
        dispatchAIAction(actions[0], { forceOpen: false })
      }
    } catch (error) {
      console.error('Chat error:', error)
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text:
            error.message ||
            (isEn
              ? 'Sorry, a temporary issue occurred. Please try again later.'
              : 'Xin lỗi, đã xảy ra sự cố tạm thời. Vui lòng thử lại sau.'),
          isError: true,
          isTyping: true,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: isEn
          ? 'Conversation cleared. How can I assist you?'
          : 'Đã làm mới hội thoại. Bạn muốn tìm hiểu thêm thông tin gì về Thuận?',
      },
    ])
  }

  const formatInlineText = (text) => {
    if (!text) return null
    const tokenRegex = /(\[[^\]]+\]\s*\([^)]+\)|\*\*.*?\*\*|`.*?`|https?:\/\/[^\s<>()]+)/g
    const parts = text.split(tokenRegex)

    return parts.map((part, index) => {
      if (!part) return null

      const mdLinkMatch = part.match(/^\[([^\]]+)\]\s*\(([^)]+)\)$/)
      if (mdLinkMatch) {
        const label = mdLinkMatch[1].trim()
        const rawUrl = mdLinkMatch[2].trim().split(/\s+/)[0]
        const url = rawUrl.replace(/^<|>$/g, '')
        const isExternal = url.startsWith('http://') || url.startsWith('https://')
        return (
          <a
            key={index}
            href={url}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="underline underline-offset-4 font-medium break-words transition-opacity duration-150 hover:opacity-75"
            style={{ color: 'var(--ink-primary)' }}
          >
            {label}
          </a>
        )
      }

      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        const inner = part.slice(2, -2)
        return (
          <strong key={index} className="font-semibold break-words" style={{ color: 'var(--ink-primary)' }}>
            {inner !== text ? formatInlineText(inner) : inner}
          </strong>
        )
      }

      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return (
          <code
            key={index}
            className="px-1.5 py-0.5 font-mono text-xs break-words"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--ink-primary)',
            }}
          >
            {part.slice(1, -1)}
          </code>
        )
      }

      if (/^https?:\/\/[^\s<>()]+$/.test(part)) {
        const cleanUrl = part.replace(/[.,;:!?)]+$/, '')
        const trailing = part.slice(cleanUrl.length)
        return (
          <React.Fragment key={index}>
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 font-mono text-xs break-all transition-opacity duration-150 hover:opacity-75"
              style={{ color: 'var(--ink-primary)' }}
            >
              {cleanUrl}
            </a>
            {trailing}
          </React.Fragment>
        )
      }

      return part
    })
  }

  const renderFormattedText = (text, showCursor = false) => {
    if (!text) return null
    const normalized = normalizeMarkdownText(text)
    const lines = normalized.split('\n')

    return lines.map((line, lineIndex) => {
      const trimmed = line.trim()
      const isLastLine = lineIndex === lines.length - 1
      const cursorElement =
        showCursor && isLastLine ? (
          <span
            className="inline-block w-1.5 h-3.5 ml-1 align-baseline select-none"
            style={{ backgroundColor: 'var(--ink-primary)' }}
          />
        ) : null

      if (!trimmed) {
        return (
          <div key={lineIndex} className="h-2">
            {cursorElement}
          </div>
        )
      }

      if (/^(\*|-|•)\s+/.test(trimmed)) {
        const cleanContent = trimmed.replace(/^(\*|-|•)\s+/, '')
        return (
          <div key={lineIndex} className="flex items-start gap-2 my-0.5">
            <span aria-hidden="true" style={{ color: 'var(--ink-muted)' }}>-</span>
            <div className="flex-1 min-w-0">
              {formatInlineText(cleanContent)}
              {cursorElement}
            </div>
          </div>
        )
      }

      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/)
      if (numMatch) {
        const [, num, numContent] = numMatch
        return (
          <div key={lineIndex} className="flex items-start gap-2 my-1">
            <span className="font-mono text-xs shrink-0" style={{ color: 'var(--ink-muted)' }}>
              {num}.
            </span>
            <div className="flex-1 min-w-0">
              {formatInlineText(numContent)}
              {cursorElement}
            </div>
          </div>
        )
      }

      return (
        <div key={lineIndex} className="leading-relaxed">
          {formatInlineText(line)}
          {cursorElement}
        </div>
      )
    })
  }

  const handleToggleAutoNavigate = () => {
    setAutoNavigate((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(AUTO_NAV_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
      return next
    })
  }

  const isDockedRightForDocs = isDesktop && isDocumentsOpen && isOpen && !isLightboxOpen
  const isDockedLeftForDrawer =
    isDesktop && Boolean(activeDrawer) && !isDocumentsOpen && !isLightboxOpen
  const isDocked = isDockedLeftForDrawer || isDockedRightForDocs

  const containerPositionClass = isDockedLeftForDrawer
    ? 'items-start'
    : 'right-5 sm:right-6 items-end'

  const containerStyle = isDockedLeftForDrawer
    ? {
        zIndex: 'var(--z-fab-docked)',
        left: '1.5rem',
        right: 'auto',
      }
    : isDockedRightForDocs
      ? {
          zIndex: 'var(--z-modal-chat)',
          right: '1.5rem',
          left: 'auto',
        }
      : {
          zIndex: 'var(--z-fab)',
          left: 'auto',
        }

  const chatWindowSizeClass = isDocked
    ? 'flex flex-col overflow-hidden mb-3 transition-[width,height] duration-300'
    : 'w-[calc(100vw_-_2.5rem)] sm:w-[400px] h-[520px] max-h-[76vh] flex flex-col overflow-hidden mb-3 transition-[width,height] duration-300'

  const chatWindowSizeStyle = isDockedRightForDocs
    ? {
        width: 'min(calc(36vw - 2rem), 420px)',
        height: 'min(calc(100dvh - 7.5rem), 700px)',
      }
    : isDockedLeftForDrawer
      ? {
          width:
            activeDrawer?.type === 'experience'
              ? 'min(calc(42vw - 3rem), 500px)'
              : 'min(calc(36vw - 3rem), 460px)',
          height: 'min(calc(100dvh - 7.5rem), 740px)',
        }
      : {}

  const chatNode = (
    <div
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={`fixed bottom-6 flex flex-col transition-all duration-300 ${containerPositionClass}`}
      style={containerStyle}
    >
      {/* Chat Window */}
      {isOpen && (
        <div
          className={chatWindowSizeClass}
          style={{
            ...chatWindowSizeStyle,
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-strong)',
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 hairline-bottom flex items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="min-w-0">
              <h3 className="text-sm font-sans font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                {isEn ? 'Portfolio Assistant' : 'Trợ lý Portfolio'}
              </h3>
              <p className="text-xs font-sans truncate" style={{ color: 'var(--ink-muted)' }}>
                {isEn ? 'Ask about skills, experience, or projects' : 'Hỏi đáp về kỹ năng, kinh nghiệm và dự án'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleAutoNavigate}
                aria-pressed={autoNavigate}
                title={
                  isEn
                    ? 'Toggle automatic page navigation and drawer opening'
                    : 'Bật/tắt tự động cuộn trang và mở chi tiết'
                }
                className="text-xs font-mono px-2 py-1 cursor-pointer transition-colors duration-150"
                style={{
                  color: autoNavigate ? 'var(--accent-limb)' : 'var(--ink-muted)',
                  border: autoNavigate
                    ? '1px solid var(--accent-limb-soft)'
                    : '1px solid var(--border-hairline)',
                  backgroundColor: autoNavigate ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
                }}
              >
                Auto
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                className="text-xs font-sans px-2 py-1 cursor-pointer transition-colors duration-150"
                style={{
                  color: 'var(--ink-muted)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {isEn ? 'Clear' : 'Mới'}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs font-sans px-2 py-1 cursor-pointer transition-colors duration-150"
                style={{
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {isEn ? 'Close' : 'Đóng'}
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 custom-scrollbar">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user'
              const hasActions = !isUser && Array.isArray(msg.actions) && msg.actions.length > 0
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className="max-w-[86%] min-w-0 break-words [overflow-wrap:anywhere] px-3.5 py-2.5 text-sm leading-relaxed font-sans"
                    style={
                      isUser
                        ? {
                            backgroundColor: 'var(--ink-primary)',
                            color: 'var(--ink-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--ink-secondary)',
                            border: '1px solid var(--border-hairline)',
                          }
                    }
                  >
                    {msg.isTyping ? (
                      <TypewriterMessage
                        text={msg.text}
                        renderFormattedText={renderFormattedText}
                        onTick={() => {
                          messagesEndRef.current?.scrollIntoView({ behavior: 'auto' })
                        }}
                        onFinish={() => {
                          setMessages((prev) =>
                            prev.map((m) => (m.id === msg.id ? { ...m, isTyping: false } : m))
                          )
                        }}
                      />
                    ) : (
                      renderFormattedText(msg.text, false)
                    )}
                  </div>

                  {hasActions && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[86%]">
                      {msg.actions.map((action, actionIdx) => (
                        <button
                          key={`${msg.id}-action-${actionIdx}`}
                          type="button"
                          onClick={() => dispatchAIAction(action, { forceOpen: true })}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors duration-150 hover:border-[var(--border-strong)]"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--ink-primary)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <span aria-hidden="true" style={{ color: 'var(--accent-limb)' }}>
                            ↗
                          </span>
                          <span>{getActionChipLabel(action, isEn)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

            {isLoading && (
              <div className="flex justify-start">
                <div
                  className="px-3.5 py-2.5 text-sm font-sans"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--ink-muted)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {isEn ? 'Thinking...' : 'Đang phản hồi...'}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          {messages.length <= 1 && (
            <div
              className="px-4 py-3 hairline-top flex flex-wrap gap-2"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              {suggestions.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(prompt)}
                  className="text-xs font-sans px-2.5 py-1.5 text-left cursor-pointer transition-colors duration-150 hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--ink-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <div
            className="p-3 hairline-top"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage()
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isEn
                    ? 'Ask about skills, experience, projects...'
                    : 'Hỏi về kỹ năng, kinh nghiệm, dự án...'
                }
                disabled={isLoading}
                className="flex-1 text-sm font-sans px-3 py-2 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="btn-solid !py-2 !px-4 shrink-0"
              >
                {isEn ? 'Send' : 'Gửi'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Quiet Monochrome FAB */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`chatbot-fab btn-hairline !py-2.5 !px-4 ${
          isDocked ? 'chatbot-fab-docked' : ''
        }`}
        style={{ backgroundColor: 'var(--bg-canvas)' }}
        aria-label={isEn ? 'Chat with AI' : 'Trò chuyện với AI'}
      >
        {isOpen
          ? isEn
            ? 'Close assistant'
            : 'Đóng trợ lý'
          : isEn
            ? 'Ask AI'
            : 'Hỏi AI'}
      </button>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(chatNode, document.body) : null
}
