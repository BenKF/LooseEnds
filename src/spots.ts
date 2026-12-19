import type { Place } from './case.ts'

export const targets: Record<Place, Record<string, string>> = {
  flat: {
    autopsy: 'Chalk outline',
    watch: 'Broken watch',
    glass: 'Wine glasses',
    call: 'Answering machine',
    home: 'Home computer',
    letter: 'Desk drawer',
    ticket: 'Damp scrap',
    door: 'Leave apartment',
  },
  lobby: {
    porter: 'Ed Finch • Night porter',
    cctv: 'Security monitor',
    log: 'Porter’s log',
    door: 'Leave lobby',
  },
  office: {
    martin: 'Martin Shaw',
    nell: 'Nell Ward',
    work: 'Arthur’s computer',
    ledger: 'Open ledger',
    grievance: 'Filing cabinet',
    door: 'Leave office',
  },
  bar: {
    vera: 'Vera Bennett',
    leon: 'Leon Price',
    barman: 'Kit Moss • Bartender',
    tags: 'Cloakroom book',
    policy: 'Open envelope',
    till: 'Cash register',
    door: 'Leave bar',
  },
  depot: {
    lockers: 'Parcel lockers',
    phone: 'Payphone',
    rentals: 'Rental log',
    door: 'Leave station',
  },
  pd: {
    lab: 'Fingerprint bench',
    records: 'Civil records terminal',
    copy: 'Coroner’s copy',
    door: 'Leave headquarters',
  },
}
