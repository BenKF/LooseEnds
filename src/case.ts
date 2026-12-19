export const places = {
  flat: ['Calder Court', 'Apartment 3B', 'Home of Arthur Bennett. The door was unlocked.'],
  lobby: ['Calder Court', 'Ground floor', 'The night porter keeps the security tapes.'],
  office: ['Bennett & Shaw', 'Accounts office', 'Arthur worked here with Martin and Nell.'],
  bar: ['The Blue Hour', 'Jazz bar', 'A regular haunt of Arthur and his clients.'],
  depot: ['Westbridge Central', 'Left luggage', 'Station lockers and a public telephone.'],
  pd: ['Police HQ', 'Records & lab', 'Compare prints and search civil records.'],
} as const

export type Place = keyof typeof places
export const ids = Object.keys(places) as Place[]
export type Tool = 'inspect' | 'print' | 'uv' | 'camera'

export const people = {
  martin: [
    'Martin Shaw',
    'Business partner',
    'office',
    'Alden Paper',
    'MS',
    'I went for a drink, then worked late. I never visited Arthur at home.',
    'Some of our clients would rather go to jail than open their books to Arthur. Try his inbox.',
    'Alden? I signed a few forms, that’s all. He had no right to read my bank mail.',
  ],
  vera: [
    'Vera Bennett',
    'Estranged wife',
    'bar',
    'Harbour Mutual',
    'VB',
    'I left the flat just after eight. Came back to work behind the bar and stayed all night.',
    'Arthur kept promising to sign our divorce papers. We shared a drink. It didn’t end well.',
    'Yes, I’m still on the policy. Until Monday, anyway. Twenty years and he leaves me with nothing.',
  ],
  nell: [
    'Nell Ward',
    'Accounts clerk',
    'office',
    'Westbridge Tribunal',
    'NW',
    'I meant to take the 9:05 but stayed for the second set. I never visited the flat.',
    'My sister lost her job because of Arthur. A year later she still won’t go near this place.',
    'The tribunal cleared her. Did he say sorry? He laughed. Try living with that.',
  ],
  leon: [
    'Leon Price',
    'Courier',
    'bar',
    'Trackside Racing',
    'LP',
    'I was playing darts here from nine until close. Ask anyone. I never went to Calder Court.',
    'I ran errands for Arthur. He liked knowing people’s business. Kept records of everything.',
    'Those betting slips were private. He said I’d lose my licence if they got out.',
  ],
} as const

export type Who = keyof typeof people
export const motiveLead: Record<Who, string> = { martin: 'ledger', vera: 'policy', nell: 'grievance', leon: 'letter' }
export const suspects = Object.keys(people) as Who[]
export const motives = ['Conceal embezzlement', 'Collect life insurance', 'Revenge for a dismissal', 'Stop blackmail']
export const weapons = [
  [
    'Brass bookend',
    'Two parallel impressions, 42 mm apart. Traces of brass.',
    'A brass bookend shaped like a locomotive. The two runners underneath are 42 mm apart.',
  ],
  [
    'Marble ashtray',
    'A crescent impression. White mineral fragments in the wound.',
    'A heavy white marble ashtray with a chipped crescent rim.',
  ],
  [
    'Steel torch',
    'A circular impression, 48 mm across. Traces of steel.',
    'A long steel torch with a round bezel, 48 mm wide.',
  ],
  [
    'Iron paperweight',
    'A triangular impression. Traces of oxidised iron.',
    'A rusty iron paperweight in the shape of a pyramid. Its tip is freshly dented.',
  ],
] as const
export const windows = ['19:30 – 20:00', '20:30 – 21:00', '21:30 – 22:00', '22:00 – 22:30']

const files = [
  [
    'Alden Paper • Audit',
    'Eleven invoices, no deliveries. £18,400 paid out of client funds. The money went straight to the person named in this file. I send the audit to the fraud squad Monday.',
  ],
  [
    'Harbour Mutual • Policy',
    'My life cover pays £80,000 to the beneficiary on this file. I’ve signed the change. If I die before it takes effect on Monday they still get every penny.',
  ],
  [
    'Westbridge Tribunal • Ruling',
    'The cashier I had dismissed was innocent. Her sibling filed this grievance: “You ruined my sister’s life. This Friday, I make you pay.”',
  ],
  [
    'Trackside Racing • Copies',
    'I have copies of every illegal bet the licence holder in this file took. Another £500 by Friday or I go to the licensing board. No more excuses.',
  ],
]

export type Entry = { title: string; body: string; source: string; time?: string }

export const caseNumber = (seed: number) => `WB-94-${String(seed).padStart(3, '0')}`

export function makeCase(seed: number) {
  let x = seed
  const next = (n: number) => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return Math.floor(x / 4294967296 * n)
  }

  const culpritIndex = seed === 1 ? 0 : next(65536) % 4
  const killer = suspects[culpritIndex]
  const weaponIndex = next(4)
  const box = String(100 + next(900))
  const cards = suspects.map((_, i) => String(1430 + next(1400) + i * 1900))
  const tags = suspects.map((_, i) => String(10 + next(18) + i * 20))
  const prints = suspects.map((_, i) => 10 + next(90) * 4 + i)
  const tag = tags[culpritIndex]
  const file = 'C' + cards[culpritIndex]
  const evidence: Record<string, Entry> = {}

  function add(id: string, title: string, source: string, body: string, time?: string) {
    evidence[id] = { title, source, body, time }
  }

  add(
    'brief', 'The Last Appointment', 'Major Crimes / 14 OCT 1994',
    'At 22:10 a neighbour found Arthur Bennett, 47, dead in his flat at Calder Court, 3B. No forced entry. The coroner has removed the body.\n\nFind the weapon, establish a motive and place a suspect at the scene. Start at the chalk outline. You have clearance to enter all six locations.',
    '22:10',
  )
  add(
    'autopsy', 'Coroner’s report', 'Dr I. Lee / Case copy',
    `ARTHUR BENNETT   •   AGE 47\n\nEstimated death: 21:30 – 22:00.\nCause: a single blow from a heavy object.\n\n${weapons[weaponIndex][1]}\n\nA watch was recovered beside the left hand. A damp scrap of paper near the door might respond to ultraviolet light.`,
    '21:30',
  )
  add(
    'watch', 'Stopped watch', 'Apartment 3B / Photograph',
    'Arthur’s watch. The glass is cracked and both hands have stopped at 21:43. A fresh scuff runs from the watch to the chalk line.',
    '21:43',
  )
  add(
    'glass', 'Print on the wine glass', 'Apartment 3B / Lift A',
    'One clear thumbprint on the rim of the second glass. No way to tell how long it has been here. Compare it with the cards at Police HQ.',
  )
  add(
    'ticket', 'Parcel ticket', 'Apartment 3B / UV reading',
    `WESTBRIDGE CENTRAL   •   LEFT LUGGAGE\nBox ${box} / issued 21:08 today.\n\nFolded in half. The ink on the wet paper was invisible in ordinary light.`,
    '21:08',
  )
  add(
    'call', 'Answering machine', 'Apartment 3B / Tape 3',
    '21:12   INCOMING   555-0188\n\n[Station chimes. A muffled voice.] “Half past nine. Just you and me. Have the originals ready.”\n\n[Announcement: last westbound service…]',
    '21:12',
  )
  add(
    'letter', 'Final demand', 'Apartment 3B / Letter',
    'Arthur,\n\nIf I don’t get those slips back tonight we’re going to have a problem. You know what you’ve cost me.\n\nLeon',
  )
  add(
    'meet', 'Private appointment', 'Arthur / Sent mail',
    'To: my office account\n\n9:30 tonight, here at the flat. They want the originals. If this goes wrong read the unsent draft on my office computer. The reference is a civil file at HQ.',
    '21:30',
  )
  add(
    'social', 'A drink first', 'Vera / Inbox',
    'I’ll come up for a glass at eight. Please sign the papers this time. I have to get back to the Blue Hour before the rush.',
    '20:00',
  )
  add(
    'porter', 'Statement: Ed Finch', 'Night porter / Calder Court',
    'The one in the yellow raincoat? I buzzed them up to 3B at half nine. A blue paper tag hung off the cuff. People wear those at the Blue Hour. Check the lobby tape.',
    '21:30',
  )
  add(
    'early', 'Lobby still • 20:16', 'Calder Court / CAM 01',
    'Vera Bennett leaves in a red jacket, carrying a folder. The earlier visitor did not stay for the whole evening.',
    '20:16',
  )
  add(
    'entry', 'Lobby still • 21:28', 'Calder Court / CAM 01',
    `A hooded figure in yellow enters and presses 3B. The reflection in the door shows a blue cloakroom tag: ${tag}. The face is hidden.`,
    '21:28',
  )
  add(
    'exit', 'Lobby still • 21:52', 'Calder Court / CAM 01',
    'The same yellow raincoat leaves. Something heavy is wrapped in a newspaper. The figure heads towards Westbridge Central.',
    '21:52',
  )
  add(
    'log', 'Porter’s log', 'Calder Court / Front desk',
    '20:02   Mrs Bennett up to 3B.\n21:29   Visitor for 3B, Arthur confirmed by intercom.\n22:10   Mrs Quill rang down, police called.',
    '21:29',
  )
  add(
    'ledger', 'Alden invoice', 'Office / Open ledger',
    'ALDEN PAPER   £18,400   PAID\n\nIn Arthur’s hand: “Martin signed these. No delivery notes. Where did the money end up?”',
  )
  add(
    'draft', files[culpritIndex][0], 'Arthur / Office drafts',
    `Civil reference: ${file}\nSubject: Tonight’s visitor\n\n${files[culpritIndex][1]}\n\nThey asked for the originals at 9:30. Keep a copy for Inspector Holt.`,
  )
  add(
    'grievance', 'Dismissal appeal', 'Office / Filing cabinet',
    'The tribunal has overturned the dismissal of Alice Ward. Compensation to be arranged. Her sister Nell is listed as the contact.',
  )
  add(
    'archive', 'Staff circular', 'Staff / Office inbox',
    'Civil files have moved to the records terminal at Police HQ. Search by C-number or by surname. Please stop calling me about this.\n\nNell',
  )
  add(
    'tags', 'Cloakroom register', 'The Blue Hour / Door book',
    `RAINCOATS   •   FRI 14 OCT\n\n${[2, 0, 3, 1].map(i => `${tags[i]}     ${people[suspects[i]][0]}`).join('\n')}\n\nTonight’s tags are blue. One copy stays sewn to the cuff until closing.`,
  )
  add(
    'policy', 'Policy renewal', 'The Blue Hour / Envelope',
    'Harbour Mutual confirms that Vera Bennett is currently the beneficiary on Arthur Bennett’s life policy. Next review: Monday.',
  )
  add(
    'barman', 'Statement: Kit Moss', 'Blue Hour / Bartender',
    'All four came in for the early set. We tagged their coats. One left for Central around nine and didn’t come back until after ten. The till tape shows who stayed to pay at the break.',
  )
  const receipts = [1, 3, 2, 0]
    .filter(i => i !== culpritIndex)
    .map((i, j) => `21:${39 + j * 4}   ${people[suspects[i]][0]}   signed`)
  add(
    'till', 'Interval receipts', 'The Blue Hour / Till roll',
    `FACE TO FACE   •   21:39 – 21:47\n${receipts.join('\n')}\n\nCalder Court is fifteen minutes away on foot.`,
    '21:39',
  )
  add(
    'phone', 'Public phone', 'Central / Kiosk',
    'WESTBRIDGE CENTRAL   555-0188\n\nA payphone next to the locker counter. The clerk records locker rentals by time.',
  )
  add(
    'rentals', 'Left luggage log', 'Central / Clerk’s copy',
    `20:02   ${100 + (Number(box) + 7) % 900}   Leather case\n21:08   ${box}   Yellow coat, asked for the phone\n22:04   ${box}   Returned, left a parcel\n\nAll boxes retained until morning.`,
    '21:08',
  )
  add(
    'weapon', weapons[weaponIndex][0], `Central / Box ${box}`,
    `${weapons[weaponIndex][2]}\n\nWrapped in yesterday’s news. A smear on the underside matches the sample Dr Lee took at 3B. There may be a usable print.`,
  )
  add(
    'coat', 'Yellow raincoat', `Central / Box ${box}`,
    `A damp yellow raincoat. Blue paper tag ${tag}, stitched to the cuff. Inside the pocket is a matchbook from the Blue Hour.`,
  )
  add(
    'lift', 'Print on the weapon', `Central / Box ${box} / Lift B`,
    'A clear print on the weapon, over the fresh stain. Compare it with a reference card at the Police HQ lab.',
  )
  add(
    'match', 'Lab result • Lift B', 'Police HQ / Identification',
    `The fresh print on the weapon matches ${people[killer][0]}. The print sits over the stain, not under it.`,
  )
  add(
    'visitor', 'Lab result • Lift A', 'Police HQ / Identification',
    'The wine glass bears Vera Bennett’s print. This shows she held it, but not when.',
  )
  add(
    'flyer', 'Friday session', 'Blue Hour / Inbox',
    'Two sets tonight. Coats checked at the door. Blue tags only, please. Kit is keeping the door book by the little table. Music stops at 21:40 for the break.',
  )
  add(
    'coffee', 'Kitchen rota', 'Martin / Office inbox',
    'Someone is still putting the good coffee in the filter machine. Whoever does it next can pay for the repairs.',
  )
  add(
    'bill', 'Telephone bill', 'Apartment 3B / Accounts',
    'Local calls, September. A single number circled in pencil: 555-0188. Someone has drawn a tiny train beside it.',
  )
  add(
    'card', 'Visiting card', 'Apartment 3B / Personal',
    'ED FINCH • CALDER COURT\nPorter on duty 18:00 to 06:00. All visitors are recorded on the lobby security tape.',
  )
  add(
    'lease', 'Lease amendment', 'Office / Tenancy',
    'Suite 42 let to Bennett & Shaw. After-hours access permitted to the partners and the accounts clerk.',
  )

  suspects.forEach((p, i) => {
    const [name, role, place, company, , alibi, relation, reply] = people[p]
    const civilInterest = ['Sole owner', 'Beneficiary', 'Grievance filed by', 'Licence holder'][i]
    add(
      'record-' + p, `C${cards[i]} • ${name}`, 'Police HQ / Civil index',
      `${name.toUpperCase()}\n${role}   /   ${company}\n\nCivil interest: ${civilInterest}.\nLast known location: ${places[place][0]}.`,
    )
    add('alibi-' + p, `${name} • Alibi`, role, alibi, '21:00')
    add('relation-' + p, `${name} • Arthur`, role, relation)
    add('reply-' + p, `${name} • ${company}`, role, reply)
    const followUp = p === killer
      ? 'All right. I went up at half past nine. We argued about his papers. But he was alive when I left. You can’t prove otherwise.'
      : p === 'leon' || p === 'vera'
        ? 'I was where I said I was. I signed at the bar. Ask to see the till tape.'
        : 'I was at the Blue Hour at the break. I paid in person. Check the till tape.'
    add('challenge-' + p, `${name} • Follow-up`, role, followUp)
  })

  return { killer, culpritIndex, weaponIndex, box, cards, tags, prints, evidence }
}

export type Mystery = ReturnType<typeof makeCase>
