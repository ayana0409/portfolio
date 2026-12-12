import React, { useEffect } from 'react'
import MainLayout from './components/layouts/MainLayout'
import HeroSection from './features/hero/HeroSection'
import AboutSection from './features/about/AboutSection'
import SkillsSection from './features/skills/SkillsSection'
import ExperienceSection from './features/experience/ExperienceSection'
import ProjectBook from './features/projects/ProjectBook'
import ContactSection from './features/contact/ContactSection'
import ChatBot from './features/chat/ChatBot'
import { PortfolioUIProvider } from './context/PortfolioUIContext'
import { trackVisit } from './services/tracker'

/**
 * Root Application Component
 * 
 * Assembles the full portfolio application using MainLayout and modular feature sections:
 * - HeroSection (SpaceX cinematic entrance)
 * - AboutSection (Backend developer narrative & stats)
 * - SkillsSection (Categorized skill matrix with interactive vertical stack)
 * - ExperienceSection (Career & Work experience showcase with deep-dive drawer)
 * - ProjectBook (Full-bleed interactive project showcase with deep-dive drawer)
 * - ContactSection (Direct contact & social links)
 * - ChatBot (Floating AI assistant powered by Cloudflare Worker + Gemini)
 * - Edge Visitor Access Logging (Cloudflare D1: portfolio_access_history)
 */
export default function App() {
  // Fire-and-forget background access tracking on initial page load
  useEffect(() => {
    trackVisit()
  }, [])

  return (
    <PortfolioUIProvider>
      <MainLayout>
        {/* ── 00. Hero Banner (Fullscreen SpaceX Style) ── */}
        <HeroSection />

        {/* ── 01. About Me Section ── */}
        <AboutSection />

        {/* ── 02. Skills & Capabilities ── */}
        <SkillsSection />

        {/* ── 03. Career & Work Experience ── */}
        <ExperienceSection />

        {/* ── 04. Full-Bleed Interactive Project Showcase ── */}
        <ProjectBook />

        {/* ── 05. Contact & Inquiries ── */}
        <ContactSection />

        {/* ── 06. Floating AI Assistant ChatBot ── */}
        <ChatBot />
      </MainLayout>
    </PortfolioUIProvider>
  )
}
