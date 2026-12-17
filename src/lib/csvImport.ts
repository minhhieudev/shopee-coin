import type { AccountStatus, ParsedCsvAccount } from '../types'

export const SAMPLE_CSV_TEMPLATE = `Account Name\tGmail\tUsername\tPhone Last 4\tPhone\tCoin Balance\tTags\tStatus\tNotes
Main Acc 01\thieu.main01@gmail.com\tshop_main_01\t8912\tiPhone 15 Pro\t45200\tMain; Priority\tActive\tPrimary deal hunter account
Shop Acc 02\ts23.shop01@gmail.com\ts23_acc_01\t4401\tSamsung S23\t18900\tDeal Hunter; Daily Rewards\tActive\t
Shop Acc 03\ts23.shop02@gmail.com\ts23_acc_02\t1105\tSamsung S23\t32400\tDeal Hunter\tActive\t
Backup XM-01\txiaomi13.sub01@gmail.com\txiaomi_01\t7720\tXiaomi 13\t9100\tBackup\tLimited\tLive coin limited`

function normalizeStatus(raw?: string): AccountStatus {
  const s = (raw ?? '').trim().toLowerCase()
  if (!s) return 'active'
  if (s === 'limited' || s.includes('hạn chế') || s.includes('han che') || s.includes('limit')) {
    return 'limited'
  }
  if (s === 'paused' || s.includes('tạm nghỉ') || s.includes('tam nghi') || s.includes('pause')) {
    return 'paused'
  }
  if (s === 'banned' || s.includes('khóa') || s.includes('khoa') || s.includes('ban')) {
    return 'banned'
  }
  return 'active'
}

function splitCsvLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.trim())
  }
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function isHeaderLine(cols: string[]): boolean {
  if ((cols[1] ?? '').includes('@')) return false
  const joined = cols.slice(0, 5).join(' ').toLowerCase()
  return (
    /\baccount\b/.test(joined) ||
    joined.includes('tên') ||
    joined.includes('ten acc') ||
    /\bname\b/.test(joined) ||
    /\bgmail\b/.test(joined) ||
    /\bemail\b/.test(joined) ||
    /\busername\b/.test(joined) ||
    joined.includes('thiết bị') ||
    /\bdevice\b/.test(joined) ||
    /\bphone\b/.test(joined)
  )
}

function parseNumberSafe(raw?: string): number {
  if (!raw) return 0
  const digits = raw.replace(/[^\d]/g, '')
  if (!digits) return 0
  const num = Number.parseInt(digits, 10)
  return Number.isNaN(num) ? 0 : Math.max(0, num)
}

export function parseCsvAccounts(rawText: string): {
  rows: ParsedCsvAccount[]
  errors: string[]
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length === 0) {
    return { rows: [], errors: [] }
  }

  const firstLine = lines[0]
  const delimiter = firstLine.includes('\t')
    ? '\t'
    : firstLine.includes(',')
      ? ','
      : ';'

  const rows: ParsedCsvAccount[] = []
  const errors: string[] = []
  let headerHasGmail = false

  lines.forEach((line, idx) => {
    const cols = splitCsvLine(line, delimiter)
    if (idx === 0 && isHeaderLine(cols)) {
      const h1 = (cols[1] ?? '').toLowerCase()
      headerHasGmail = h1.includes('gmail') || h1.includes('email')
      return
    }

    const name = (cols[0] ?? '').trim()
    if (!name) {
      errors.push(`Row ${idx + 1}: Missing account name.`)
      return
    }

    const hasGmailColumn =
      headerHasGmail || cols.length >= 9 || (cols[1] ?? '').includes('@')
    const offset = hasGmailColumn ? 1 : 0

    const gmail = hasGmailColumn ? cols[1]?.trim() || null : null
    const username = cols[1 + offset]?.trim() || null
    const rawPhone = (cols[2 + offset] ?? '').replace(/\D/g, '')
    const phoneLast4 = rawPhone ? rawPhone.slice(-4) : null
    const deviceName = cols[3 + offset]?.trim() || null
    const coinBalance = parseNumberSafe(cols[4 + offset])
    const rawTags = cols[5 + offset]?.trim() || ''
    const tagSplitter = delimiter === '\t' ? /[;|,/]/ : /[;|/]/
    const tags = rawTags
      ? rawTags
          .split(tagSplitter)
          .map((t) => t.trim())
          .filter(Boolean)
      : []
    const status = normalizeStatus(cols[6 + offset])
    const notes = cols[7 + offset]?.trim() || null

    rows.push({
      name,
      gmail,
      username,
      phoneLast4,
      deviceName,
      coinBalance,
      tags,
      status,
      notes,
    })
  })

  return { rows, errors }
}
