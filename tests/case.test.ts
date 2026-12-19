import assert from 'node:assert/strict'
import { test } from 'node:test'
import { caseNumber, makeCase, motiveLead, motives, people, suspects, weapons, windows } from '../src/case.ts'
import { fresh, grade } from '../src/game.ts'

test('the default case is WB-94-001 and has Martin as the culprit', () => {
  assert.equal(caseNumber(1), 'WB-94-001')
  assert.equal(makeCase(1).killer, 'martin')
})

test('128 cases have consistent evidence, varied culprits, and solvable reports', () => {
  const killers = new Set<string>()

  for (let seed = 1; seed <= 128; seed++) {
    const c = makeCase(seed)
    const { cards, tags, prints, culpritIndex, killer, box, evidence } = c
    const name = people[killer][0]
    const civilReference = `C${cards[culpritIndex]}`
    const tag = tags[culpritIndex]
    const record = `record-${killer}`
    killers.add(killer)

    assert.equal(new Set(tags).size, 4, `tags for seed ${seed}`)
    assert.equal(new Set(cards).size, 4, `civil cards for seed ${seed}`)
    assert.equal(new Set(prints).size, 4, `prints for seed ${seed}`)
    assert.ok(evidence.draft.body.includes(`Civil reference: ${civilReference}\n`))
    assert.equal(evidence[record].title, `${civilReference} • ${name}`)
    assert.ok(evidence.entry.body.includes(`cloakroom tag: ${tag}.`))
    assert.ok(evidence.coat.body.includes(`Blue paper tag ${tag},`))
    assert.ok(evidence.tags.body.includes(`${tag}     ${name}\n`))

    const phoneNumber = evidence.call.body.match(/INCOMING   ([\d-]+)/)?.[1]
    assert.ok(phoneNumber)
    assert.ok(evidence.phone.body.includes(`WESTBRIDGE CENTRAL   ${phoneNumber}`))
    assert.ok(evidence.ticket.body.includes(`Box ${box} / issued 21:08 today.`))
    assert.ok(evidence.rentals.body.includes(`21:08   ${box}   Yellow coat, asked for the phone`))
    assert.ok(evidence.rentals.body.includes(`22:04   ${box}   Returned, left a parcel`))
    assert.equal(evidence.weapon.source, `Central / Box ${box}`)

    const game = fresh(seed)
    game.found = Object.keys(evidence)
    game.report = {
      suspect: killer,
      weapon: weapons[c.weaponIndex][0],
      motive: motives[culpritIndex],
      time: windows[2],
      means: 'weapon',
      reason: 'draft',
      opportunity: 'match',
    }
    const solved = grade(game)
    assert.equal(solved.score, 7, `full report for seed ${seed}`)
    assert.equal(solved.verdict, 'Case closed')
    const wrong = suspects.find(suspect => suspect !== killer)!
    assert.equal(grade({ ...game, report: { ...game.report, suspect: wrong } }).verdict, 'Wrong suspect')

    game.found = ['brief', 'autopsy', 'weapon', 'draft', record, 'entry', 'tags']
    game.report.opportunity = 'entry'
    const minimal = grade(game, c)
    assert.equal(minimal.score, 7, `minimal report for seed ${seed}`)
    assert.equal(minimal.verdict, 'Case closed')

    const uncollected = grade({ ...game, report: { ...game.report, opportunity: 'match' } }, c)
    assert.equal(uncollected.score, 6)
    assert.equal(uncollected.tests.find(([label]) => label === 'Opportunity')?.[1], false)

    game.found = game.found.filter(id => id !== 'tags')
    assert.equal(grade(game, c).score, 6)
    game.found = game.found.filter(id => id !== record)
    assert.equal(grade(game, c).score, 5)
    game.found = game.found.filter(id => id !== 'weapon')
    assert.equal(grade(game, c).score, 4)
  }

  assert.equal(killers.size, 4)
})

test('opportunity citations must belong to a complete evidence trail', () => {
  const c = makeCase(1)
  const game = fresh(1)
  const passes = (opportunity: string, found: string[]) => {
    const result = grade({ ...game, found, report: { ...game.report, opportunity } }, c)
    return result.tests.find(([label]) => label === 'Opportunity')?.[1]
  }
  const entryTrail = ['entry', 'tags']
  const coatTrail = ['porter', 'coat', 'tags', 'exit']

  for (const id of entryTrail) assert.equal(passes(id, entryTrail), true)
  for (const id of coatTrail) assert.equal(passes(id, coatTrail), true)
  for (const id of ['porter', 'coat', 'exit']) {
    assert.equal(passes(id, [...entryTrail, id]), false)
  }
  assert.equal(passes('entry', ['entry']), false)
  assert.equal(passes('coat', coatTrail.filter(id => id !== 'exit')), false)
  assert.equal(passes('match', ['match']), false)
  assert.equal(passes('match', ['lift', 'match']), true)
  assert.equal(passes('challenge-martin', ['challenge-martin']), true)
  assert.equal(passes('challenge-martin', []), false)
  assert.equal(passes('challenge-vera', ['challenge-vera']), false)
})

test('submitted grades stay fixed until revised', () => {
  const g = fresh(1)
  g.found = ['entry', 'tags']
  g.report.opportunity = 'entry'
  g.submitted = true
  g.review = ['entry']
  assert.equal(grade(g).tests.at(-1)?.[1], false)
  g.submitted = false
  assert.equal(grade(g).tests.at(-1)?.[1], true)
})

test('a personal document must be corroborated to replace the civil record', () => {
  for (let seed = 1; seed <= 16; seed++) {
    const game = fresh(seed)
    const c = makeCase(seed)
    const subject = motiveLead[c.killer]
    game.found = ['draft', subject]
    game.report.reason = subject
    assert.equal(grade(game, c).tests[5][1], false)
    game.found.push(`reply-${c.killer}`)
    assert.equal(grade(game, c).tests[5][1], true)
    game.report.reason = `record-${c.killer}`
    assert.equal(grade(game, c).tests[5][1], false)
  }
})
