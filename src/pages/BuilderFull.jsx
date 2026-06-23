import React, { useEffect, useMemo, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

const STORAGE_KEY = 'resume_builder_v1_v2'

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16)
}

function normalizeSkills(skills) {
  return Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean) : []
}

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '<')
    .replaceAll('>', '>')
}

function formatDateRange(start, end) {
  const s = (start || '').trim()
  const e = (end || '').trim()
  if (!s && !e) return ''
  if (s && !e) return `${s} – Present`
  if (!s && e) return `Until ${e}`
  return `${s} – ${e}`
}

function sanitizeUrl(value) {
  const v = (value || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  if (v.includes('@')) return v
  return 'https://' + v
}

function validateLinkedIn(value) {
  const v = String(value || '').trim()
  if (!v) return { ok: false, reason: 'LinkedIn is required' }
  return { ok: v.toLowerCase().includes('linkedin.com'), reason: 'Must contain linkedin.com' }
}

function validateGitHub(value) {
  const v = String(value || '').trim()
  if (!v) return { ok: false, reason: 'GitHub is required' }
  return { ok: v.toLowerCase().includes('github.com'), reason: 'Must contain github.com' }
}

function validatePortfolio(value) {
  const v = String(value || '').trim()
  if (!v) return { ok: false, reason: 'Portfolio is required (can be any website)' }
  const looksUrl = /https?:\/\//i.test(v) || v.includes('.') || v.includes('/')
  return { ok: looksUrl, reason: 'Please enter a valid website (e.g., portfolio.com)' }
}

function toTagList(technologiesText) {
  return String(technologiesText || '')
    .split(/[,•\n]/g)
    .map((x) => x.trim())
    .filter(Boolean)
}

const defaultState = {
  theme: 'dark',
  template: 'classic_ats',

  design: {
    mode: 'form', // 'form' | 'design'
    densityPreset: 'balanced', // 'compact' | 'balanced' | 'spacious'
    fontPreset: {
      family: 'system',
      sizePx: 11.5,
      lineHeight: 1.5,
    },
    columnLeftPct: 35,

    visibility: {
      education: true,
      skills: true,
      experience: true,
      projects: true,
      certifications: true,
      awards: false, // hidden by default
    },

    sectionOrder: ['education', 'skills', 'experience', 'projects', 'certifications', 'awards'],

    // Phase 2+ : per-section text sizing (Phase 1 wired globally already via density)
    sectionFontSizesPx: {
      education: 11.5,
      skills: 11.5,
      experience: 11.5,
      projects: 11.5,
      certifications: 11.5,
      awards: 11.5,
    },
  },

  personal: {
    fullName: 'Jonathan Brettlee',
    email: 'jonathan.brettlee@example.com',
    phone: '+1 (555) 123-4567',
    address: 'San Francisco, CA',
    linkedin: 'https://linkedin.com/in/jonathanbrettlee',
    github: 'https://github.com/jonathanbrettlee',
    portfolio: 'jonathanbrettlee.com',
  },

  summary:
    'UI/UX Designer and Full Stack Developer building ATS-friendly resumes and professional product experiences with strong UX fundamentals, Figma workflows, and measurable impact.',

  education: [
    {
      id: uid(),
      degree: 'B.Tech CSE',
      institution: 'Takshashila University',
      year: '2023–2027',
      score: '',
      startYear: '2023',
      endYear: '2027',
      cgpa: '8.7 / 10',
      location: 'India',
    },
  ],

  experience: [
    {
      id: uid(),
      company: 'Digital Heroes',
      role: 'UI/UX Designer | Full Stack Developer',
      start: '2024',
      end: '',
      duration: 'Present',
      description:
        'Designed a resume builder UX with real-time preview to reduce user drop-off.\nImproved accessibility and layout hierarchy, increasing readability for ATS parsing.\nBuilt features in React + Vite with smooth autosave and PDF export.',
    },
  ],

  skills: [
    'UI Design',
    'UX Research',
    'Wireframing',
    'Prototyping',
    'Figma',
    'React',
    'JavaScript',
    'Accessibility',
    'Design Systems',
  ],

  projects: [
    {
      id: uid(),
      name: 'ATS-Friendly Resume Builder',
      technologies: 'React, Vite, Tailwind, HTML2Canvas, jsPDF',
      description:
        'A Canva-style resume editor with template selection, ATS scoring, and instant HTML preview.\nGenerated PDF export and structured sections for cleaner parsing.',
      github: 'https://github.com/jonathanbrettlee/ats-resume-builder',
      liveUrl: 'https://example.com',
    },
  ],

  certifications: [
    {
      id: uid(),
      name: 'Google UX Design (Professional Certificate) — Sample',
      issuer: 'Google',
      year: '2025',
    },
  ],

  achievements: [
    { id: uid(), text: 'Built and shipped a production-ready resume editor with real-time ATS insights.' },
  ],
}

function buildResumeHTML({ template, data }) {
  const personal = data.personal || {}
  const skills = normalizeSkills(data.skills)
  const summary = data.summary || ''

  const design = data.design || {}
  const columnLeftPct = Number.isFinite(design?.columnLeftPct) ? design.columnLeftPct : 35

  // Minimal, ATS-safe design controls (Phase 1)
  const densityPreset = design?.densityPreset || 'balanced'
  const densityVars =
    densityPreset === 'compact'
      ? { sectionGap: 18, lineHeight: 1.42 }
      : densityPreset === 'spacious'
        ? { sectionGap: 28, lineHeight: 1.58 }
        : { sectionGap: 24, lineHeight: design?.fontPreset?.lineHeight || 1.5 }

  const fontPreset = design?.fontPreset || {}
  const fontSizePx = Number.isFinite(fontPreset?.sizePx) ? fontPreset.sizePx : 11.5
  const lineHeight = Number.isFinite(fontPreset?.lineHeight) ? fontPreset.lineHeight : densityVars.lineHeight

  const sectionFontSizesPx = design?.sectionFontSizesPx || {}

  const visibility = design?.visibility || {}

  const education = Array.isArray(data.education) ? data.education : []
  const experience = Array.isArray(data.experience) ? data.experience : []
  const projects = Array.isArray(data.projects) ? data.projects : []
  const certifications = Array.isArray(data.certifications) ? data.certifications : []
  const achievements = Array.isArray(data.achievements) ? data.achievements : []

  const educ = education.filter(
    (e) =>
      String(e?.degree || '').trim() ||
      String(e?.institution || '').trim() ||
      String(e?.year || '').trim() ||
      String(e?.score || '').trim() ||
      String(e?.startYear || '').trim() ||
      String(e?.endYear || '').trim() ||
      String(e?.cgpa || '').trim() ||
      String(e?.location || '').trim(),
  )

  const exp = experience.filter(
    (x) =>
      String(x?.company || '').trim() ||
      String(x?.role || '').trim() ||
      String(x?.start || '').trim() ||
      String(x?.end || '').trim() ||
      String(x?.duration || '').trim() ||
      String(x?.description || '').trim(),
  )

  const projs = projects.filter(
    (p) =>
      String(p?.name || '').trim() ||
      String(p?.technologies || '').trim() ||
      String(p?.description || '').trim() ||
      String(p?.github || '').trim() ||
      String(p?.liveUrl || '').trim(),
  )

  const certs = certifications.filter(
    (c) => String(c?.name || '').trim() || String(c?.issuer || '').trim() || String(c?.year || '').trim(),
  )

  const ach = achievements.filter((a) => String(a?.text || '').trim())

  const name = personal.fullName?.trim() ? escapeHtml(personal.fullName) : 'JONATHAN BRETTLEE'
  const role = (personal.portfolio || '').trim() || 'UI/UX Designer | Full-Stack Developer'

  const email = (personal.email || '').trim()
  const phone = (personal.phone || '').trim()

  const linkedinRaw = (personal.linkedin || '').trim()
  const githubRaw = (personal.github || '').trim()
  const portfolioRaw = (personal.portfolio || '').trim()

  const linkedinV = validateLinkedIn(linkedinRaw)
  const githubV = validateGitHub(githubRaw)
  const portfolioV = validatePortfolio(portfolioRaw)

  const linkedin = linkedinV.ok ? linkedinRaw : ''
  const github = githubV.ok ? githubRaw : ''
  const portfolio = portfolioV.ok ? portfolioRaw : ''

  const sectionTitle = (txt) => `<div class="sec-title"><span>${escapeHtml(txt)}</span></div>`
  const dividerLine = `<div class="divider-line"></div>`

  const isATS = String(template).includes('ats')
  function splitIntoBullets(text) {
    const raw = String(text || '').trim()
    if (!raw) return []
    return raw
      .split(/\n+/g)
      .flatMap((line) => line.split(/[,•]/g))
      .map((x) => x.trim())
      .filter(Boolean)
  }

  function bulletsToHTML(bullets) {
    const safe = bullets.slice(0, 6).map((b) => `<li>${escapeHtml(b)}</li>`).join('')
    return `<ul class="bullets">${safe}</ul>`
  }

  function shortenUrlDisplay(value, maxLen = 28) {
    const v = String(value || '').trim()
    if (!v) return ''
    if (v.length <= maxLen) return v
    return v.slice(0, maxLen - 1) + '…'
  }

  function shortenEmailDisplay(value) {
    const v = String(value || '').trim()
    if (!v) return ''
    const at = v.indexOf('@')
    const local = at >= 0 ? v.slice(0, at) : v
    // Show prefix like "jonathan..." (per your example)
    if (local.length <= 8) return local
    return local.slice(0, 8) + '…'
  }

  const location = (personal.address || '').trim() || (personal.location || '').trim() || ''
  const headerBlock = `
    <div class="header-block">
      <div class="header-divider" aria-hidden="true">${dividerLine}</div>

      <div class="header-name resume-name">${name}</div>

      <div class="header-contact-grid" aria-label="Header and contact">
        <div class="resume-tagline">${escapeHtml(role || '')}</div>

        <div class="contact-row" aria-label="Contact details">
          ${
            email
              ? `<span class="contact-item"><span class="contact-text">${escapeHtml(shortenEmailDisplay(email))}</span></span>`
              : ''
          }
          ${
            phone
              ? `<span class="contact-item"><span class="contact-text">${escapeHtml(shortenUrlDisplay(phone, 18))}</span></span>`
              : ''
          }
          ${
            linkedin
              ? `<span class="contact-item"><span class="contact-text">${escapeHtml(shortenUrlDisplay(linkedin, 26))}</span></span>`
              : ''
          }
          ${
            github
              ? `<span class="contact-item"><span class="contact-text">${escapeHtml(shortenUrlDisplay(github, 26))}</span></span>`
              : ''
          }
          ${
            portfolio
              ? `<span class="contact-item"><span class="contact-text">${escapeHtml(shortenUrlDisplay(portfolio, 26))}</span></span>`
              : ''
          }
        </div>

        ${location ? `<div class="contact-row contact-row-2" aria-label="Location">${`${
          location ? `<span class="contact-item"><span class="contact-text">${escapeHtml(location)}</span></span>` : ''
        }`}</div>` : ''}
      </div>

      <div class="header-divider" aria-hidden="true">${dividerLine}</div>
    </div>
  `

  const aboutBlock =
    summary.trim().length > 0
      ? `<div class="about-section">
           <div class="about-heading">PROFESSIONAL SUMMARY</div>
           <div class="about-body">${escapeHtml(summary).replaceAll('\n', '<br/>')}</div>
           <div class="divider-line divider-line-summary" aria-hidden="true"></div>
         </div>`
      : `<div class="about-section">
           <div class="about-heading">PROFESSIONAL SUMMARY</div>
           <div class="about-body">${escapeHtml(
             'Aspiring UI/UX Designer with experience in\nFigma, Wireframing, Prototyping and\nResponsive Design...',
           ).replaceAll('\n', '<br/>')}</div>
           <div class="divider-line divider-line-summary" aria-hidden="true"></div>
         </div>`

  const educationHTML = educ.length
    ? `<div class="section">
         ${sectionTitle('EDUCATION')}
         ${educ
           .map(
             (e) => `
           <div class="row">
             <div class="row-top">
               <div class="row-main">${escapeHtml(e.degree || '')}</div>
               <div class="row-meta">${escapeHtml(e.year || '')}${e.score ? ' • ' + escapeHtml(e.score) : ''}</div>
             </div>
             ${e.institution ? `<div class="row-sub">${escapeHtml(e.institution)}</div>` : ''}
           </div>
         `,
           )
           .join('')}
       </div>`
    : `<div class="section">${sectionTitle('EDUCATION')}</div>`

  const experienceHTML = exp.length
    ? `<div class="section">
         ${sectionTitle('PROFESSIONAL EXPERIENCE')}
         ${exp
           .map(
             (x) => {
               const bullets = splitIntoBullets(x.description)
               const primary = bullets[0] ? bullets[0] : ''
               const rest = bullets.length > 1 ? bullets.slice(1) : []
               return `
           <div class="exp-block">
             <div class="exp-top">
               <div class="exp-role">${escapeHtml(x.role || '')}</div>
               <div class="exp-dates">
                 ${escapeHtml(formatDateRange(x.start, x.end))}
                 ${x.duration ? ' • ' + escapeHtml(x.duration) : ''}
               </div>
             </div>
             ${x.company ? `<div class="exp-company">${escapeHtml(x.company)}</div>` : ''}
             ${
               bullets.length
                 ? `<div class="exp-bullets">
                      <div class="exp-primary-bullet">${primary ? '• ' + escapeHtml(primary) : ''}</div>
                      ${rest.length ? bulletsToHTML(rest) : ''}
                    </div>`
                 : ''
             }
           </div>
         `
             },
           )
           .join('')}
       </div>`
    : `<div class="section">${sectionTitle('PROFESSIONAL EXPERIENCE')}</div>`

  function categorizeSkillsForATS(tokens) {
    const upper = tokens.map((t) => String(t || '').trim())
    const designKeys = ['ui design', 'ux research', 'wireframing', 'prototyping', 'figma', 'design systems', 'accessibility', 'user-centered', 'responsive']
    const devKeys = ['react', 'javascript', 'firebase', 'node', 'express', 'tailwind', 'html', 'css', 'git', 'typescript']
    const hasKey = (t, keys) => keys.some((k) => t.toLowerCase().includes(k))
    const design = upper.filter((t) => hasKey(t, designKeys))
    const dev = upper.filter((t) => hasKey(t, devKeys))
    return { design, dev }
  }

  const skillsHTML = skills.length
    ? isATS
      ? (() => {
          const { design, dev } = categorizeSkillsForATS(skills)
          const designBullets = design.length ? `<div class="skills-ats-block"><div class="skills-ats-subtitle">Design</div><ul class="bullets">${design.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>` : ''
          const devBullets = dev.length ? `<div class="skills-ats-block"><div class="skills-ats-subtitle">Development</div><ul class="bullets">${dev.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>` : ''
          return `<div class="section">
            ${sectionTitle('SKILLS')}
            ${designBullets}
            ${devBullets}
          </div>`
        })()
      : `<div class="section">
           ${sectionTitle('SKILLS')}
           <div class="skills-chips">${skills.map((s) => `<span class="skill-chip">${escapeHtml(s)}</span>`).join('')}</div>
         </div>`
    : `<div class="section">${sectionTitle('SKILLS')}</div>`

  const projectsHTML = projs.length
    ? `<div class="section">
         ${sectionTitle('PROJECTS')}
         ${projs
           .map((p) => {
             const tech = toTagList(p.technologies)
             const linksText = [
               p.github ? escapeHtml(sanitizeUrl(p.github) || p.github) : '',
               p.liveUrl ? escapeHtml(sanitizeUrl(p.liveUrl) || p.liveUrl) : '',
             ]
               .filter(Boolean)
               .join(' | ')
             const bullets = splitIntoBullets(p.description)
             return `
               <div class="proj-card">
                 <div class="proj-top">
                   <div class="proj-title">${escapeHtml(p.name || '')}</div>
                   ${linksText ? `<div class="proj-links">${linksText}</div>` : ''}
                 </div>
                 ${tech.length ? `<div class="proj-tech">${escapeHtml(tech.join(' • '))}</div>` : ''}
                 ${
                   bullets.length
                     ? `<div class="proj-bullets">${bulletsToHTML(bullets.slice(0, 4))}</div>`
                     : p.description
                       ? `<div class="row-desc">${escapeHtml(p.description).replaceAll('\n', '<br/>')}</div>`
                       : ''
                 }
               </div>
             `
           })
           .join('')}
       </div>`
    : `<div class="section">${sectionTitle('PROJECTS')}</div>`

  const certificationsHTML = certs.length
    ? `<div class="section">
         ${sectionTitle('CERTIFICATIONS')}
         ${certs
           .map(
             (c) => `
           <div class="row">
             <div class="row-top">
               <div class="row-main">${escapeHtml(c.name || '')}</div>
               <div class="row-meta">${escapeHtml(c.year || '')}</div>
             </div>
             ${c.issuer ? `<div class="row-sub">${escapeHtml(c.issuer || '')}</div>` : ''}
           </div>
         `,
           )
           .join('')}
       </div>`
    : `<div class="section">${sectionTitle('CERTIFICATIONS')}</div>`

  const awardsHTML = ach.length
    ? `<div class="section">
         ${sectionTitle('AWARDS')}
         <ul class="bullets">${ach.map((a) => `<li>${escapeHtml(a.text || '')}</li>`).join('')}</ul>
       </div>`
    : `<div class="section">${sectionTitle('AWARDS')}</div>`

  const templateToClass = {
    classic_ats: 'resume-light',
    modern_ats: 'resume-modern',
    executive: 'resume-exec',
    minimal: 'resume-min',
    dark_portfolio: 'resume-dark',
    ui_ux_designer: 'resume-uiux',
    software_engineer: 'resume-se',
  }

  const themeClass = templateToClass[template] || 'resume-light'

  const sectionOrder = Array.isArray(design?.sectionOrder) ? design.sectionOrder : ['education', 'skills', 'experience', 'projects', 'certifications', 'awards']

  const sectionBlocks = {
    education: educationHTML,
    skills: skillsHTML,
    experience: experienceHTML,
    projects: projectsHTML,
    certifications: certificationsHTML,
    awards: awardsHTML,
  }

  const isVisible = (key) => {
    if (key === 'education') return visibility.education !== false
    if (key === 'skills') return visibility.skills !== false
    if (key === 'experience') return visibility.experience !== false
    if (key === 'projects') return visibility.projects !== false
    if (key === 'certifications') return visibility.certifications !== false
    if (key === 'awards') return visibility.awards !== false
    return true
  }

  const columnKey = (key) => {
    // Phase 1: keep ATS 2-column mapping, but allow reorder within each column.
    if (key === 'experience' || key === 'projects') return 'right'
    return 'left'
  }

  const orderedKeys = sectionOrder.length ? sectionOrder : ['education', 'skills', 'experience', 'projects', 'certifications', 'awards']
  const leftKeys = orderedKeys.filter((k) => isVisible(k) && columnKey(k) === 'left')
  const rightKeys = orderedKeys.filter((k) => isVisible(k) && columnKey(k) === 'right')

  const wrapSection = (key, html) => {
    const s = sectionFontSizesPx?.[key]
    const px = Number.isFinite(s) ? s : fontSizePx
    return `<div style="font-size:${px}px;">${html}</div>`
  }

  const leftHTML = leftKeys.map((k) => wrapSection(k, sectionBlocks[k])).join('')
  const rightHTML = rightKeys.map((k) => wrapSection(k, sectionBlocks[k])).join('')

  return `
  <div
    class="${themeClass} classic-ats resume-wrap"
    style="
      --resume-section-gap:${densityVars.sectionGap}px;
      --resume-base-font-size:${fontSizePx}px;
      --resume-base-line-height:${lineHeight};
    "
  >
    ${headerBlock}
    ${aboutBlock}

    <div
      class="resume-body"
      style="grid-template-columns:${columnLeftPct}% ${100 - columnLeftPct}%;"
    >
      <div class="left-column">
        ${leftHTML}
      </div>

      <div class="right-column">
        ${rightHTML}
      </div>
    </div>
  </div>
  `
}

function computeATSFeedback({ state }) {
  const data = state || {}
  const personal = data.personal || {}
  const skills = normalizeSkills(data.skills)
  const experience = Array.isArray(data.experience) ? data.experience : []
  const projects = Array.isArray(data.projects) ? data.projects : []
  const summary = data.summary || ''

  const email = String(personal.email || '').trim()
  const phone = String(personal.phone || '').trim()
  const hasEmail = email.length > 0
  const hasPhone = phone.length > 0

  const hasSkills = skills.length >= 5
  const hasSummary = String(summary || '').trim().length > 50
  const hasProjects = projects.filter((p) => String(p?.name || '').trim()).length > 0
  const hasExperience = experience.some(
    (x) =>
      String(x?.role || '').trim() ||
      String(x?.company || '').trim() ||
      String(x?.description || '').trim() ||
      String(x?.duration || '').trim(),
  )

  let score = 0
  if (hasEmail) score += 15
  if (hasPhone) score += 15
  if (skills.length >= 5) score += 20
  if (String(summary || '').trim().length > 50) score += 15
  if (hasProjects) score += 15
  if (hasExperience) score += 20

  score = Math.max(0, Math.min(100, Math.round(score)))
  const strong = score >= 70

  const checks = [
    { label: 'Email', ok: hasEmail, detail: hasEmail ? 'Email added' : 'Add an email address' },
    { label: 'Phone', ok: hasPhone, detail: hasPhone ? 'Phone added' : 'Add a phone number' },
    { label: 'Skills', ok: hasSkills, detail: hasSkills ? 'Skills added' : 'Add at least 5 skills' },
    {
      label: 'Summary',
      ok: hasSummary,
      detail: hasSummary ? 'Summary length looks good' : 'Write a 50+ character summary',
    },
    { label: 'Projects', ok: hasProjects, detail: hasProjects ? 'Projects added' : 'Add at least 1 project' },
    {
      label: 'Experience',
      ok: hasExperience,
      detail: hasExperience
        ? 'Experience added'
        : 'Add experience entries (company/role/duration/description)',
    },
  ]

  return { score, strong, items: checks }
}

export default function BuilderFull() {
  const [state, setState] = useState(defaultState)
  const [activeTab, setActiveTab] = useState('personal')
  const [isDownloading, setIsDownloading] = useState(false)

  const previewRef = useRef(null)

  const [premiumBusyAction, setPremiumBusyAction] = useState(null)

  const [toast, setToast] = useState(null)
  function showToast(title, body) {
    setToast({ title, body, id: uid() })
    window.setTimeout(() => {
      setToast((t) => (t?.title === title ? null : t))
    }, 2600)
  }

  async function runPremium(actionKey, fn) {
    if (premiumBusyAction) return
    setPremiumBusyAction(actionKey)
    try {
      await fn()
    } finally {
      setPremiumBusyAction(null)
    }
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)

      setState((prev) => ({
        ...prev,
        ...(parsed || {}),
        personal: { ...prev.personal, ...(parsed?.personal || {}) },
        education: Array.isArray(parsed?.education) ? parsed.education : prev.education,
        experience: Array.isArray(parsed?.experience) ? parsed.experience : prev.experience,
        skills: Array.isArray(parsed?.skills) ? parsed.skills : prev.skills,
        projects: Array.isArray(parsed?.projects) ? parsed.projects : prev.projects,
        certifications: Array.isArray(parsed?.certifications) ? parsed.certifications : prev.certifications,
        achievements: Array.isArray(parsed?.achievements) ? parsed.achievements : prev.achievements,
      }))
    } catch (e) {
      console.warn('Failed to load resume builder state:', e)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore
    }
  }, [state])

  const ats = useMemo(() => computeATSFeedback({ state }), [state])
  const resumeHTML = useMemo(() => buildResumeHTML({ template: state.template, data: state }), [state])

  function updatePersonal(patch) {
    setState((prev) => ({ ...prev, personal: { ...prev.personal, ...patch } }))
  }

  function updateField(patch) {
    setState((prev) => ({ ...prev, ...patch }))
  }

  function normalizeSkillToken(token) {
    return String(token || '')
      .trim()
      .replace(/^[\[\(“"']+/, '')
      .replace(/[\]\)”"']+$/, '')
      .trim()
      .replace(/\s+/g, ' ')
  }

  function parseSkillsFromText(text) {
    const raw = String(text || '')
    if (!raw.trim()) return []
    const hasExplicitSep = /[,•\n]/.test(raw)
    const parts = raw
      .split(hasExplicitSep ? /[,•\n]+/g : / +/g)
      .map((s) => s.trim())
      .filter(Boolean)
    return parts
  }

  function addSkills(tokens) {
    setState((prev) => {
      const current = Array.isArray(prev.skills) ? prev.skills : []
      const next = [...current]

      for (const t of tokens) {
        const skill = normalizeSkillToken(t)
        if (!skill) continue
        const exists = next.some((s) => String(s).trim().toLowerCase() === skill.toLowerCase())
        if (!exists) next.push(skill)
      }
      return { ...prev, skills: next }
    })
  }

  async function downloadPDF() {
    if (isDownloading) return
    if (!previewRef.current) return
    setIsDownloading(true)

    try {
      const rect = previewRef.current.getBoundingClientRect()
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: 0,
        windowWidth: Math.round(rect.width || 794),
        windowHeight: Math.round(rect.height || 1123),
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'pt', 'a4')

      const pageWidth = pdf.internal.pageSize.getWidth()
      const imgProps = pdf.getImageProperties(imgData)
      const imgHeight = (imgProps.height * pageWidth) / imgProps.width

      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, imgHeight)
      pdf.save(`${(state.personal.fullName || 'resume').trim().replace(/\s+/g, '_')}.pdf`)
    } catch (e) {
      console.error('PDF export failed:', e)
      alert('PDF export failed. Check console for details.')
    } finally {
      setIsDownloading(false)
    }
  }

  const scoreColor = ats.score >= 70 ? '#22c55e' : ats.score >= 45 ? '#f59e0b' : '#ef4444'
  const exp0 = state.experience?.[0] || {}
  const proj0 = state.projects?.[0] || {}
  const certifications0 = state.certifications || []
  const achievements0 = state.achievements || []
  const cert0 = certifications0?.[0] || { id: uid(), name: '', issuer: '', year: '' }
  const ach0 = achievements0?.[0] || { id: uid(), text: '' }

  const [skillInput, setSkillInput] = useState('')

  function premiumImproveSummary() {
    const current = String(state.summary || '')
    const name = String(state.personal.fullName || '').trim()

    const cur = current.trim()
    const hasImpactStyle =
      /\b(impact|results|measured|metrics|improved|increased|reduced|delivered)\b/i.test(cur) &&
      /\b(ATS|user|interview|stakeholder|performance|quality)\b/i.test(cur)

    if (cur.length >= 80 && hasImpactStyle) {
      showToast('Summary already strong', 'No changes needed—your summary looks ATS-friendly.')
      return
    }

    const hint = name ? `As ${name.split(' ')[0]}-led work, I` : 'I'
    const next = `${cur ? cur + ' ' : ''}${hint} build ATS-friendly, user-focused experiences with clear hierarchy, measurable impact, and polished UI details.`.trim()
    setState((p) => ({ ...p, summary: next }))
    showToast('Summary updated', 'AI improve summary applied.')
  }

  function premiumGenerateSkills() {
    const existing = normalizeSkills(state.skills)
    const curLen = existing.length
    if (curLen >= 8) {
      showToast('Skills already strong', 'No changes needed—ATS skills look covered.')
      return
    }

    const role = String(exp0.role || '')
    const company = String(exp0.company || '')
    const projTech = String(state.projects?.[0]?.technologies || '')

    const candidates = [
      ...toTagList(projTech),
      ...(role ? role.split(/[\/|,]/g) : []),
      ...(company ? company.split(/[\/|,]/g) : []),
      'Figma',
      'Design Systems',
      'Accessibility',
      'React',
      'UI Design',
      'UX Research',
      'Wireframing',
      'Prototyping',
    ].flat()

    const merged = [...existing]
    for (const c of candidates) {
      const norm = String(c).trim()
      if (!norm) continue
      if (!merged.some((s) => String(s).toLowerCase() === norm.toLowerCase())) merged.push(norm)
      if (merged.length >= 10) break
    }

    setState((p) => ({ ...p, skills: merged }))
    showToast('Skills generated', `Added ${Math.max(0, merged.length - curLen)} new skills.`)
  }

  function premiumRewriteExperience() {
    const desc = String(exp0.description || '').trim()
    if (!desc) {
      showToast('Add experience first', 'Write a description in your first experience entry, then try again.')
      return
    }

    const alreadyBullety = /^\s*([•-]|•\s+)/m.test(desc)
    const parts = desc.split(/[,•\n]/g).map((x) => x.trim()).filter(Boolean)
    if (parts.length < 2) {
      showToast('Need more detail', 'Add at least 2 bullet-worthy points (comma/newline separated).')
      return
    }

    if (alreadyBullety && parts.length >= 3 && /\b(impact|improved|increased|reduced|delivered|built|shipped)\b/i.test(desc)) {
      showToast('Experience already strong', 'No changes needed—your bullets already look impact-driven.')
      return
    }

    const first = parts[0]
    const rest = parts.slice(1, 4)
    const nextDesc =
      `• ${first.charAt(0).toUpperCase() + first.slice(1)}.\n` +
      rest.map((p) => `• ${p.charAt(0).toUpperCase() + p.slice(1)}.`).join('\n')

    setState((p) => ({
      ...p,
      experience: [
        {
          ...(p.experience?.[0] || { id: uid() }),
          description: nextDesc,
          role: p.experience?.[0]?.role || '',
          company: p.experience?.[0]?.company || '',
          start: p.experience?.[0]?.start || '',
          end: p.experience?.[0]?.end || '',
          duration: p.experience?.[0]?.duration || '',
        },
        ...(p.experience || []).slice(1),
      ],
    }))

    showToast('Experience rewritten', 'Converted your description into ATS-friendly bullet points.')
  }

  function premiumATSSuggestions() {
    const hasEmail = String(state.personal.email || '').trim().length > 0
    const hasSkills = normalizeSkills(state.skills).length >= 5
    const hasSummary = String(state.summary || '').trim().length > 50
    const hasProjects = (state.projects || []).some((p) => String(p?.name || '').trim())
    const hasExperience = (state.experience || []).some((x) => String(x?.role || '').trim() || String(x?.company || '').trim() || String(x?.description || '').trim())

    // Actionable in this order (most blocking first)
    if (!hasEmail) {
      setActiveTab('personal')
      showToast('ATS: missing email', 'Add an email address in Personal to improve ATS parsing.')
      return
    }
    if (!hasSkills) {
      runPremium('ats-skills', () => {
        premiumGenerateSkills()
      })
      return
    }
    if (!hasSummary) {
      runPremium('ats-summary', () => {
        premiumImproveSummary()
      })
      return
    }
    if (!hasProjects) {
      setActiveTab('projects')
      showToast('ATS: add at least 1 project', 'Projects help recruiters verify skills quickly.')
      return
    }
    if (!hasExperience) {
      setActiveTab('experience')
      showToast('ATS: add experience', 'Include company/role/duration and bullet points.')
      return
    }

    setActiveTab('sections')
    showToast('ATS looks solid', 'All core sections are present. Review formatting for best results.')
  }

  function addEducationEntry() {
    setState((prev) => ({
      ...prev,
      education: [
        ...(Array.isArray(prev.education) ? prev.education : []),
        {
          id: uid(),
          degree: '',
          institution: '',
          year: '',
          score: '',
          startYear: '',
          endYear: '',
          cgpa: '',
          location: '',
        },
      ],
    }))
  }

  function updateEducation(id, patch) {
    setState((prev) => ({
      ...prev,
      education: (prev.education || []).map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }))
  }

  function removeEducation(id) {
    setState((prev) => ({
      ...prev,
      education: (prev.education || []).filter((e) => e.id !== id),
    }))
  }

  function addExperienceEntry() {
    setState((prev) => ({
      ...prev,
      experience: [
        ...(Array.isArray(prev.experience) ? prev.experience : []),
        {
          id: uid(),
          company: '',
          role: '',
          start: '',
          end: '',
          duration: '',
          description: '',
        },
      ],
    }))
  }

  function updateExperience(id, patch) {
    setState((prev) => ({
      ...prev,
      experience: (prev.experience || []).map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }))
  }

  function removeExperience(id) {
    setState((prev) => ({
      ...prev,
      experience: (prev.experience || []).filter((e) => e.id !== id),
    }))
  }

  function addProjectEntry() {
    setState((prev) => ({
      ...prev,
      projects: [
        ...(Array.isArray(prev.projects) ? prev.projects : []),
        {
          id: uid(),
          name: '',
          technologies: '',
          description: '',
          github: '',
          liveUrl: '',
        },
      ],
    }))
  }

  function updateProject(id, patch) {
    setState((prev) => ({
      ...prev,
      projects: (prev.projects || []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  }

  function removeProject(id) {
    setState((prev) => ({
      ...prev,
      projects: (prev.projects || []).filter((p) => p.id !== id),
    }))
  }

  function renderEditor() {
    if (activeTab === 'personal') {
      return (
        <div className="form-grid">
          <div className="input-group">
            <label>Full Name</label>
            <input className="input" value={state.personal.fullName} onChange={(e) => updatePersonal({ fullName: e.target.value })} />
          </div>
          <div className="input-group" />

          <div className="input-group">
            <label>Email</label>
            <input className="input" value={state.personal.email} onChange={(e) => updatePersonal({ email: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Phone</label>
            <input className="input" value={state.personal.phone} onChange={(e) => updatePersonal({ phone: e.target.value })} />
          </div>
          <div className="input-group">
            <label>LinkedIn</label>
            <input className="input" value={state.personal.linkedin} onChange={(e) => updatePersonal({ linkedin: e.target.value })} />
          </div>
          <div className="input-group">
            <label>GitHub</label>
            <input className="input" value={state.personal.github} onChange={(e) => updatePersonal({ github: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Portfolio (role/title)</label>
            <input className="input" value={state.personal.portfolio} onChange={(e) => updatePersonal({ portfolio: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Address</label>
            <input className="input" value={state.personal.address} onChange={(e) => updatePersonal({ address: e.target.value })} />
          </div>
        </div>
      )
    }

    if (activeTab === 'summary') {
      return (
        <div>
          <label>ABOUT ME (Professional summary)</label>
          <textarea className="textarea" value={state.summary} onChange={(e) => updateField({ summary: e.target.value })} />
        </div>
      )
    }

    if (activeTab === 'skills') {
      return (
        <div>
          <label>Skills</label>
          <input
            className="input"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onPaste={(e) => {
              e.preventDefault()
              const text = e.clipboardData?.getData('text/plain') || ''
              const tokens = parseSkillsFromText(text)
              if (!tokens.length) return
              addSkills(tokens)
              setSkillInput('')
            }}
            onKeyDown={(e) => {
              const key = e.key
              if (key === 'Enter' || key === ',' || key === 'Tab') {
                e.preventDefault()
                const liveValue = e.currentTarget.value || ''
                const tokens = parseSkillsFromText(liveValue)
                if (tokens.length) addSkills(tokens)
                setSkillInput('')
                return
              }
              if (key === 'Backspace' && skillInput === '' && (state.skills || []).length) {
                e.preventDefault()
                setState((prev) => ({ ...prev, skills: (prev.skills || []).slice(0, -1) }))
              }
            }}
            placeholder="Java, React, Python..."
          />

          <div className="chip-row" style={{ marginTop: 10 }}>
            {(state.skills || []).map((skill, index) => (
              <span key={`${skill}-${index}`} className="chip" title={skill}>
                <span style={{ fontWeight: 950 }}>[{skill}]</span>
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      skills: (prev.skills || []).filter((_, i) => i !== index),
                    }))
                  }
                >
                  ✕
                </button>
              </span>
            ))}

            <div className="ats-check">
              <span className="ats-check-icon" aria-hidden="true">
                {ats.items.find((x) => x.label === 'Skills')?.ok ? '✓' : '⚠'}
              </span>
              <span className="ats-check-label">Skills</span>
            </div>

            <div className="ats-check ats-warn-row">
              <span className="ats-check-icon" aria-hidden="true">
                {ats.items.find((x) => x.label === 'Projects')?.ok ? '✓' : '⚠'}
              </span>
              <span className="ats-check-label">Add Projects</span>
            </div>

            <div className="ats-card-foot">
              {ats.strong ? '🟢 Looks strong for ATS.' : '⚠ Improve flagged items.'}
            </div>
          </div>
        </div>
      )
    }

    if (activeTab === 'education') {
      return (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
            <div>
              <label>Education</label>
            </div>
            <button type="button" className="btn btn-primary" onClick={addEducationEntry}>
              + Add Education
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
            {(state.education || []).map((e) => (
              <div key={e.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                  <div className="section-title" style={{ marginBottom: 0 }}>
                    Entry
                  </div>
                  <button type="button" className="btn btn-ghost" onClick={() => removeEducation(e.id)} disabled={(state.education || []).length <= 1}>
                    Remove
                  </button>
                </div>

                <div className="form-grid" style={{ marginTop: 12 }}>
                  <div className="input-group">
                    <label>Degree</label>
                    <input className="input" value={e.degree} onChange={(ev) => updateEducation(e.id, { degree: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>University</label>
                    <input className="input" value={e.institution} onChange={(ev) => updateEducation(e.id, { institution: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>CGPA / Score</label>
                    <input className="input" value={e.cgpa} onChange={(ev) => updateEducation(e.id, { cgpa: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Year</label>
                    <input className="input" value={e.year} onChange={(ev) => updateEducation(e.id, { year: ev.target.value })} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (activeTab === 'experience') {
      return (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
            <div>
              <label>Experience</label>
            </div>
            <button type="button" className="btn btn-primary" onClick={addExperienceEntry}>
              + Add Experience
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
            {(state.experience || []).map((x) => (
              <div key={x.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                  <div className="section-title" style={{ marginBottom: 0 }}>
                    Entry
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => removeExperience(x.id)}
                    disabled={(state.experience || []).length <= 1}
                  >
                    Remove
                  </button>
                </div>

                <div className="form-grid" style={{ marginTop: 12 }}>
                  <div className="input-group">
                    <label>Company</label>
                    <input className="input" value={x.company} onChange={(ev) => updateExperience(x.id, { company: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Role</label>
                    <input className="input" value={x.role} onChange={(ev) => updateExperience(x.id, { role: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Duration (e.g., 1 yr 6 mo)</label>
                    <input className="input" value={x.duration} onChange={(ev) => updateExperience(x.id, { duration: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Start (optional)</label>
                    <input className="input" value={x.start} onChange={(ev) => updateExperience(x.id, { start: ev.target.value })} />
                  </div>
                </div>

                <div className="form-grid" style={{ marginTop: 12 }}>
                  <div className="input-group">
                    <label>End (optional)</label>
                    <input className="input" value={x.end} onChange={(ev) => updateExperience(x.id, { end: ev.target.value })} />
                  </div>
                  <div className="input-group" />
                </div>

                <div className="input-group" style={{ marginTop: 12 }}>
                  <label>Description (bullets separated by new lines / commas)</label>
                  <textarea className="textarea" value={x.description} onChange={(ev) => updateExperience(x.id, { description: ev.target.value })} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (activeTab === 'projects') {
      return (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
            <div>
              <label>Projects</label>
            </div>
            <button type="button" className="btn btn-primary" onClick={addProjectEntry}>
              + Add Projects
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 12 }}>
            {(state.projects || []).map((p) => (
              <div key={p.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                  <div className="section-title" style={{ marginBottom: 0 }}>
                    Project
                  </div>
                  <button type="button" className="btn btn-ghost" onClick={() => removeProject(p.id)} disabled={(state.projects || []).length <= 1}>
                    Remove
                  </button>
                </div>

                <div className="form-grid" style={{ marginTop: 12 }}>
                  <div className="input-group">
                    <label>Name</label>
                    <input className="input" value={p.name} onChange={(ev) => updateProject(p.id, { name: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Technologies (comma-separated)</label>
                    <input className="input" value={p.technologies} onChange={(ev) => updateProject(p.id, { technologies: ev.target.value })} />
                  </div>
                </div>

                <div className="form-grid" style={{ marginTop: 12 }}>
                  <div className="input-group">
                    <label>GitHub URL</label>
                    <input className="input" value={p.github} onChange={(ev) => updateProject(p.id, { github: ev.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Live URL</label>
                    <input className="input" value={p.liveUrl} onChange={(ev) => updateProject(p.id, { liveUrl: ev.target.value })} />
                  </div>
                </div>

                <div className="input-group" style={{ marginTop: 12 }}>
                  <label>Description</label>
                  <textarea className="textarea" value={p.description} onChange={(ev) => updateProject(p.id, { description: ev.target.value })} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (activeTab === 'templates') {
      const templates = [
        { key: 'classic_ats', title: 'ATS Preview', sub: 'Clean + scannable', tag: 'ATS' },
        { key: 'modern_ats', title: 'Modern Preview', sub: 'Sleek + readable', tag: 'Modern' },
        { key: 'executive', title: 'Executive Preview', sub: 'Leadership-focused', tag: 'Exec' },
        { key: 'minimal', title: 'Minimal Preview', sub: 'Simple + compact', tag: 'Lean' },
        { key: 'dark_portfolio', title: 'Dark Preview', sub: 'Bold + visual', tag: 'Portfolio' },
      ]

      return (
        <div>
          <label>Template Gallery</label>

          <div className="template-gallery-frames">
            {templates.map((t) => (
              <div
                key={t.key}
                role="button"
                tabIndex={0}
                className="template-frame"
                data-active={state.template === t.key ? 'true' : 'false'}
                aria-label={`Select template: ${t.title}`}
                onClick={() => setState((p) => ({ ...p, template: t.key }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setState((p) => ({ ...p, template: t.key }))
                }}
              >
                <div className="template-frame-top">
                  <div className="template-frame-title">{t.title}</div>
                  <div className="template-frame-tag">{t.tag}</div>
                </div>

                <div className="template-frame-preview" aria-hidden="true">
                  <div style={{ position: 'absolute', left: 14, top: 12, fontWeight: 950, fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
                    Preview
                  </div>
                  <pre>
                    {`┌─────────┐
│ ${t.tag.padEnd(7, ' ')} │
│ Preview │
└─────────┘`}
                  </pre>
                  <div className="mini-accent" />
                </div>

                <div className="ats-card-foot" style={{ marginTop: 10, fontSize: 12.5 }}>
                  {t.sub}
                </div>
              </div>
            ))}
          </div>

          <div className="ats-card-foot" style={{ marginTop: 12 }}>
            Tip: Download PDF reflects this exact template.
          </div>
        </div>
      )
    }

    if (activeTab === 'sections') {
      return (
        <div className="ats-card-foot">
          Resume preview updates instantly. Edit: Personal / Summary / Education / Experience / Projects / Skills.
        </div>
      )
    }

    return (
      <div>
        <div className="ats-card-foot">Select a section to edit.</div>
      </div>
    )
  }

  const topTabs = [
    { key: 'personal', label: 'Personal' },
    { key: 'summary', label: 'Summary' },
    { key: 'education', label: 'Education' },
    { key: 'experience', label: 'Experience' },
    { key: 'projects', label: 'Projects' },
    { key: 'skills', label: 'Skills' },
    { key: 'templates', label: 'Templates' },
  ]

  const [previewScale, setPreviewScale] = useState(1)
  const scaleOptions = [
    { label: '80%', value: 0.8 },
    { label: '100%', value: 1 },
    { label: '125%', value: 1.25 },
    { label: 'Fit', value: 1 },
  ]

  function handleFit() {
    // Keep this simple: “Fit” makes the preview scale 1; responsive CSS handles sizing.
    setPreviewScale(1)
  }

  return (
    <div className="builder-full">
      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          <div className="toast-inner">
            <div className="toast-title">{toast.title}</div>
            <div className="toast-body">{toast.body}</div>
          </div>
        </div>
      ) : null}

      <div className="builder-left">
        <div
          className="builder-professional-topbar"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 50,
            marginBottom: 12,
            padding: '12px 14px',
            borderRadius: 18,
            border: '1px solid rgba(255,255,255,0.10)',
            background: 'rgba(15,23,42,0.35)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ fontWeight: 950, letterSpacing: '-0.02em' }}>ATS Score</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <div className="ats-score" style={{ color: scoreColor, fontSize: 18 }}>
                {ats.score}/100
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 900, color: 'rgba(255,255,255,0.68)' }}>{ats.strong ? 'Strong' : 'Optimize'}</div>
            </div>
          </div>
        </div>

        <div className="builder-leftnav" aria-label="Resume sections navigation">
          <div className="builder-primary-tabs" role="tablist" aria-label="Sections navigation">
            {[
              { key: 'personal', emoji: '👤', label: 'Personal' },
              { key: 'summary', emoji: '📝', label: 'Summary' },
              { key: 'experience', emoji: '💼', label: 'Experience' },
              { key: 'sections', emoji: '✨', label: 'All' },

              { key: 'education', emoji: '🎓', label: 'Education' },
              { key: 'projects', emoji: '🚀', label: 'Projects' },
              { key: 'skills', emoji: '🧠', label: 'Skills' },
              { key: 'achievements', emoji: '🏆', label: 'Achievements' },
              { key: 'certifications', emoji: '📜', label: 'Certifications' },
              { key: 'templates', emoji: '🎨', label: 'Templates' },
            ].map((t) => {
              const isActive = activeTab === t.key || (t.key === 'sections' && activeTab === 'sections') || (t.key === 'achievements' && activeTab === 'sections') || (t.key === 'certifications' && activeTab === 'sections')
              const target =
                t.key === 'sections'
                  ? 'sections'
                  : t.key === 'achievements' || t.key === 'certifications'
                    ? 'sections'
                    : t.key

              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`builder-leftnav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveTab(target)}
                  aria-label={`Edit ${t.label}`}
                >
                  <span className="builder-leftnav-emoji" aria-hidden="true">
                    {t.emoji}
                  </span>
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="editor-card">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
            <button
              type="button"
              className="btn"
              onClick={() => setState((p) => ({ ...p, design: { ...p.design, mode: 'form' } }))}
              style={{
                opacity: state.design?.mode !== 'design' ? 1 : 0.72,
                borderColor: state.design?.mode !== 'design' ? 'rgba(124,58,237,0.6)' : 'rgba(255,255,255,0.10)',
                background: state.design?.mode !== 'design' ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.03)',
                fontWeight: 950,
              }}
            >
              Form Mode
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setState((p) => ({ ...p, design: { ...p.design, mode: 'design' } }))}
              style={{
                opacity: state.design?.mode === 'design' ? 1 : 0.78,
                fontWeight: 950,
              }}
            >
              Design Mode ✨
            </button>
          </div>

          {state.design?.mode === 'design' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Theme (lite)</div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {[
                    { label: 'ATS Professional', template: 'classic_ats' },
                    { label: 'Modern', template: 'modern_ats' },
                    { label: 'Executive', template: 'executive' },
                    { label: 'Minimal', template: 'minimal' },
                    { label: 'Designer (UI/UX)', template: 'ui_ux_designer' },
                  ].map((t) => (
                    <button
                      key={t.template}
                      type="button"
                      className="btn"
                      onClick={() => setState((p) => ({ ...p, template: t.template }))}
                      style={{
                        padding: '8px 12px',
                        opacity: state.template === t.template ? 1 : 0.72,
                        borderColor: state.template === t.template ? 'rgba(124,58,237,0.6)' : 'rgba(255,255,255,0.10)',
                        background: state.template === t.template ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.03)',
                        fontWeight: 950,
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Density</div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  {['compact', 'balanced', 'spacious'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="btn"
                      onClick={() => setState((p) => ({ ...p, design: { ...p.design, densityPreset: d } }))}
                      style={{
                        padding: '8px 12px',
                        opacity: state.design?.densityPreset === d ? 1 : 0.72,
                        borderColor: state.design?.densityPreset === d ? 'rgba(124,58,237,0.6)' : 'rgba(255,255,255,0.10)',
                        background: state.design?.densityPreset === d ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.03)',
                        fontWeight: 950,
                      }}
                    >
                      {d === 'compact' ? 'Compact' : d === 'balanced' ? 'Balanced' : 'Spacious'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Columns</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                    <div style={{ fontWeight: 900 }}>Education Column</div>
                    <div style={{ fontWeight: 950, color: 'rgba(255,255,255,0.82)' }}>
                      {state.design?.columnLeftPct ?? 35}% | {100 - (state.design?.columnLeftPct ?? 35)}%
                    </div>
                  </div>

                  <input
                    type="range"
                    min={30}
                    max={50}
                    value={state.design?.columnLeftPct ?? 35}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        design: { ...p.design, columnLeftPct: Number(e.target.value) },
                      }))
                    }
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Show/Hide Sections</div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {[
                    ['education', 'Education'],
                    ['skills', 'Skills'],
                    ['projects', 'Projects'],
                    ['experience', 'Experience'],
                    ['certifications', 'Certifications'],
                    ['awards', 'Awards'],
                  ].map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={state.design?.visibility?.[key] !== false}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            design: { ...p.design, visibility: { ...p.design.visibility, [key]: e.target.checked } },
                          }))
                        }
                      />
                      <span style={{ fontWeight: 900 }}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Section Text Size</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[
                    ['education', 'Education'],
                    ['skills', 'Skills'],
                    ['experience', 'Experience'],
                    ['projects', 'Projects'],
                    ['certifications', 'Certifications'],
                    ['awards', 'Awards'],
                  ].map(([key, label]) => (
                    <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                        <div style={{ fontWeight: 900 }}>{label}</div>
                        <div style={{ fontWeight: 950, color: 'rgba(255,255,255,0.82)' }}>
                          {state.design?.sectionFontSizesPx?.[key] ?? 11.5}px
                        </div>
                      </div>

                      <input
                        type="range"
                        min={9}
                        max={14}
                        step={0.5}
                        value={state.design?.sectionFontSizesPx?.[key] ?? 11.5}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            design: {
                              ...p.design,
                              sectionFontSizesPx: {
                                ...p.design.sectionFontSizesPx,
                                [key]: Number(e.target.value),
                              },
                            },
                          }))
                        }
                        style={{ width: '100%' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 14, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ fontWeight: 950, marginBottom: 10, letterSpacing: '-0.01em' }}>Section Order</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {Array.isArray(state.design?.sectionOrder) &&
                    state.design.sectionOrder.map((k, idx) => {
                      const visible = state.design?.visibility?.[k] !== false
                      if (!visible) return null
                      const label =
                        k === 'education'
                          ? 'Education'
                          : k === 'skills'
                            ? 'Skills'
                            : k === 'experience'
                              ? 'Experience'
                              : k === 'projects'
                                ? 'Projects'
                                : k === 'certifications'
                                  ? 'Certifications'
                                  : 'Awards'

                      const move = (dir) => {
                        setState((p) => {
                          const order = Array.isArray(p.design?.sectionOrder) ? [...p.design.sectionOrder] : []
                          const i = order.indexOf(k)
                          if (i < 0) return p
                          const j = i + dir
                          if (j < 0 || j >= order.length) return p
                          const tmp = order[j]
                          order[j] = order[i]
                          order[i] = tmp
                          return { ...p, design: { ...p.design, sectionOrder: order } }
                        })
                      }

                      return (
                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                          <div style={{ fontWeight: 950 }}>{label}</div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" className="btn btn-ghost" onClick={() => move(-1)} disabled={idx === 0} style={{ padding: '8px 10px' }}>
                              ↑
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => move(1)}
                              disabled={idx === (state.design?.sectionOrder?.length ?? 1) - 1}
                              style={{ padding: '8px 10px' }}
                            >
                              ↓
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
                <div className="ats-card-foot" style={{ marginTop: 10 }}>
                  Note: Phase 1 uses safe reorder (within sections), no free element movement.
                </div>
              </div>
            </div>
          ) : (
            renderEditor()
          )}
        </div>

        {/* Hide AI/premium CTA by default to avoid “fake feature” feel */}
        {false ? (
          <div className="premium-card card-glass">
            <div className="premium-title">Premium Features</div>
            <div className="premium-actions">
              <button
                className="premium-action"
                type="button"
                onClick={() => runPremium('summary', premiumImproveSummary)}
                disabled={!!premiumBusyAction}
                aria-busy={premiumBusyAction === 'summary'}
              >
                <span aria-hidden="true">✨</span> AI Improve Summary
                {premiumBusyAction === 'summary' ? <span className="premium-loading">…</span> : null}
              </button>

              <button
                className="premium-action"
                type="button"
                onClick={() => runPremium('skills', premiumGenerateSkills)}
                disabled={!!premiumBusyAction}
                aria-busy={premiumBusyAction === 'skills'}
              >
                <span aria-hidden="true">✨</span> Generate Skills
                {premiumBusyAction === 'skills' ? <span className="premium-loading">…</span> : null}
              </button>

              <button
                className="premium-action"
                type="button"
                onClick={() => runPremium('experience', premiumRewriteExperience)}
                disabled={!!premiumBusyAction}
                aria-busy={premiumBusyAction === 'experience'}
              >
                <span aria-hidden="true">✨</span> Rewrite Experience
                {premiumBusyAction === 'experience' ? <span className="premium-loading">…</span> : null}
              </button>

              <button
                className="premium-action"
                type="button"
                onClick={() => runPremium('ats', premiumATSSuggestions)}
                disabled={!!premiumBusyAction}
                aria-busy={premiumBusyAction === 'ats'}
              >
                <span aria-hidden="true">✨</span> ATS Suggestions
                {premiumBusyAction === 'ats' ? <span className="premium-loading">…</span> : null}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="builder-right">
        <div
          className="builder-professional-topbar"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 50,
            padding: '12px 14px',
            borderRadius: 18,
            border: '1px solid rgba(255,255,255,0.10)',
            background: 'rgba(15,23,42,0.35)',
            backdropFilter: 'blur(10px)',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontWeight: 950, letterSpacing: '-0.02em', fontSize: 14 }}>Resume Builder</div>
            <div style={{ fontSize: 12.5, fontWeight: 900, color: 'rgba(255,255,255,0.68)' }}>
              ATS {ats.score}/100 • {ats.strong ? 'Strong' : 'Optimize'}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn" type="button" onClick={() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              Preview
            </button>
            <button className="btn btn-primary" type="button" onClick={downloadPDF} disabled={isDownloading} style={{ whiteSpace: 'nowrap' }}>
              {isDownloading ? 'Preparing PDF...' : 'Download PDF'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
          {scaleOptions.map((o) => (
            <button
              key={o.label}
              type="button"
              className="btn"
              onClick={() => {
                if (o.label === 'Fit') return handleFit()
                setPreviewScale(o.value)
              }}
              style={{
                padding: '8px 12px',
                borderRadius: 999,
                opacity: o.label === 'Fit' ? 1 : previewScale === o.value ? 1 : 0.72,
                borderColor: o.label === 'Fit' ? 'rgba(255,255,255,0.12)' : previewScale === o.value ? 'rgba(124,58,237,0.6)' : 'rgba(255,255,255,0.10)',
                background: o.label === 'Fit' ? 'rgba(255,255,255,0.05)' : previewScale === o.value ? 'rgba(124,58,237,0.18)' : 'rgba(255,255,255,0.03)',
              }}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="preview-workspace">
          <div className="preview-paper-shell">
            <div
              ref={previewRef}
              className="preview-a4-capture"
              style={{
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }}
            >
              <div className="preview-a4-inner resume-page">
                <div dangerouslySetInnerHTML={{ __html: resumeHTML }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

