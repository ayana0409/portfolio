/**
 * Typography & Text Styling Configuration
 *
 * Bold, visual geometric sans-serif system (SpaceX Minimal Cinematic):
 * - Plus Jakarta Sans (700–800) for high-impact headlines, section titles, and project names
 * - Inter (400–600) for clean body copy and readable metadata
 * - JetBrains Mono (400–500) strictly for indices, dates, and tech identifiers
 */

export const typographyConfig = {
  hero: {
    role: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-medium',
    },
    name: {
      size: 'text-[length:var(--text-hero)]',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.035em] leading-[0.98]',
    },
    slogan: {
      size: 'text-[length:var(--text-lead)]',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-[44ch]',
    },
  },

  section: {
    index: {
      size: 'text-xs',
      color: 'text-[var(--ink-muted)]',
      style: 'font-mono font-medium',
    },
    title: {
      size: 'text-[length:var(--text-section)]',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.03em] leading-[1.06]',
    },
    subtitle: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-[56ch]',
    },
  },

  about: {
    bio: {
      size: 'text-lg sm:text-xl lg:text-2xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-sans font-normal leading-[1.6] max-w-[56ch]',
    },
    pillarValue: {
      size: 'text-lg sm:text-xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-bold tracking-[-0.02em] leading-snug',
    },
    pillarLabel: {
      size: 'text-sm',
      color: 'text-[var(--ink-muted)]',
      style: 'font-sans font-normal',
    },
  },

  skills: {
    categoryIndex: {
      size: 'text-xs',
      color: 'text-[var(--ink-muted)]',
      style: 'font-mono font-medium',
    },
    categoryTitle: {
      size: 'text-base sm:text-lg lg:text-xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-bold tracking-[-0.02em] leading-snug',
    },
    item: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal',
    },
  },

  experience: {
    role: {
      size: 'text-[length:var(--text-title)]',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.025em] leading-tight',
    },
    company: {
      size: 'text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-semibold',
    },
    meta: {
      size: 'text-sm',
      color: 'text-[var(--ink-muted)]',
      style: 'font-mono font-normal',
    },
    summary: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-[60ch]',
    },
    drawer: {
      role: {
        size: 'text-2xl sm:text-3xl',
        color: 'text-[var(--ink-primary)]',
        style: 'font-display font-extrabold tracking-[-0.025em] leading-tight',
      },
      company: {
        size: 'text-base',
        color: 'text-[var(--ink-secondary)]',
        style: 'font-sans font-semibold',
      },
      meta: {
        size: 'text-sm',
        color: 'text-[var(--ink-muted)]',
        style: 'font-mono font-normal',
      },
      summary: {
        size: 'text-base',
        color: 'text-[var(--ink-primary)]',
        style: 'font-sans font-normal leading-relaxed',
      },
      sectionHeading: {
        size: 'text-sm',
        color: 'text-[var(--ink-muted)]',
        style: 'font-display font-bold',
      },
      itemText: {
        size: 'text-sm sm:text-base',
        color: 'text-[var(--ink-secondary)]',
        style: 'font-sans font-normal leading-relaxed',
      },
    },
  },

  projects: {
    listName: {
      size: 'text-[length:var(--text-project-item)]',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.03em] leading-[1.12]',
    },
    title: {
      size: 'text-xl sm:text-2xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-bold tracking-[-0.02em] leading-snug',
    },
    summary: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-[58ch]',
    },
    meta: {
      size: 'text-xs sm:text-sm',
      color: 'text-[var(--ink-muted)]',
      style: 'font-mono font-normal',
    },
    drawer: {
      title: {
        size: 'text-2xl sm:text-3xl',
        color: 'text-[var(--ink-primary)]',
        style: 'font-display font-extrabold tracking-[-0.025em] leading-tight',
      },
      summary: {
        size: 'text-base',
        color: 'text-[var(--ink-primary)]',
        style: 'font-sans font-normal leading-relaxed',
      },
      sectionHeading: {
        size: 'text-sm',
        color: 'text-[var(--ink-muted)]',
        style: 'font-display font-bold',
      },
      featureDescription: {
        size: 'text-sm sm:text-base',
        color: 'text-[var(--ink-secondary)]',
        style: 'font-sans font-normal leading-relaxed',
      },
    },
  },

  contact: {
    sectionTitle: {
      size: 'text-[length:var(--text-section)]',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.03em] leading-[1.06]',
    },
    sectionSubtitle: {
      size: 'text-base sm:text-lg',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-[52ch]',
    },
    rowLabel: {
      size: 'text-sm',
      color: 'text-[var(--ink-muted)]',
      style: 'font-sans font-medium',
    },
    rowValue: {
      size: 'text-lg sm:text-2xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-bold tracking-[-0.02em] break-all sm:break-normal',
    },
    footerText: {
      size: 'text-sm',
      color: 'text-[var(--ink-muted)]',
      style: 'font-sans font-normal',
    },
  },

  documents: {
    title: {
      size: 'text-2xl sm:text-3xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-extrabold tracking-[-0.025em] leading-tight',
    },
    subtitle: {
      size: 'text-sm sm:text-base',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed max-w-xl',
    },
    cardTitle: {
      size: 'text-xl',
      color: 'text-[var(--ink-primary)]',
      style: 'font-display font-bold tracking-[-0.02em] leading-snug',
    },
    cardDescription: {
      size: 'text-sm',
      color: 'text-[var(--ink-secondary)]',
      style: 'font-sans font-normal leading-relaxed',
    },
  },
}

/**
 * Compiles nested typography configuration into merged Tailwind utility strings.
 */
function compileTypography(config) {
  const result = {}

  for (const [sectionKey, sectionValue] of Object.entries(config)) {
    if (sectionValue && typeof sectionValue === 'object') {
      result[sectionKey] = {}

      for (const [itemKey, itemValue] of Object.entries(sectionValue)) {
        if (itemValue && typeof itemValue === 'object') {
          if ('size' in itemValue || 'color' in itemValue || 'style' in itemValue) {
            result[sectionKey][itemKey] = [
              itemValue.size,
              itemValue.color,
              itemValue.style,
            ]
              .filter(Boolean)
              .join(' ')
              .trim()
              .replace(/\s+/g, ' ')
          } else {
            result[sectionKey][itemKey] = {}
            for (const [subKey, subValue] of Object.entries(itemValue)) {
              if (subValue && typeof subValue === 'object') {
                result[sectionKey][itemKey][subKey] = [
                  subValue.size,
                  subValue.color,
                  subValue.style,
                ]
                  .filter(Boolean)
                  .join(' ')
                  .trim()
                  .replace(/\s+/g, ' ')
              } else {
                result[sectionKey][itemKey][subKey] = subValue
              }
            }
          }
        } else {
          result[sectionKey][itemKey] = itemValue
        }
      }
    } else {
      result[sectionKey] = sectionValue
    }
  }

  return result
}

export const typography = compileTypography(typographyConfig)
export default typography
