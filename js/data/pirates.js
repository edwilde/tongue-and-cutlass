/** The roster. Stats run from 1 to 5; `special` names an effect in engine.js. */
export const PIRATES = [
  { id: 'quill', name: 'Pepper Quill', job: 'Runaway law clerk', color: '#ffd166', home: 'market', nerve: 4, flair: 2,
    special: { id: 'fineprint', name: 'Fine Print', text: 'Six comebacks to read instead of four' },
    win: 'Judgment for the plaintiff. Costs to be paid in hats.', lose: 'I shall appeal this.' },
  { id: 'gale', name: 'Morwenna Gale', job: 'Storm captain', color: '#7fd8ff', home: 'storm', nerve: 2, flair: 4,
    special: { id: 'squall', name: 'Sudden Squall', text: 'Half the time to answer' },
    win: 'Fair winds. You will need them to get home.', lose: 'A change in the weather. That is all.' },
  { id: 'brisket', name: 'Barnaby Brisket', job: "Ship's cook", color: '#ffb088', home: 'tavern', nerve: 3, flair: 3,
    special: { id: 'seconds', name: 'Second Helping', text: 'Brisket insults again, even if answered' },
    win: 'Served cold, with a side of humble pie.', lose: 'I have been tenderised.' },
  { id: 'leech', name: 'Dr Septima Leech', job: "Ship's surgeon", color: '#b8f2c0', home: 'distillery', nerve: 4, flair: 2,
    special: { id: 'bleed', name: 'Bloodletting', text: "Drains all the rival's flair if it lands" },
    win: 'The operation was a success. For me.', lose: 'Physician, heal thyself. Quickly.' },
  { id: 'fathom', name: 'Tobias Fathom', job: 'Deep-sea salvager', color: '#f2c14e', home: 'graveyard', nerve: 2, flair: 4,
    special: { id: 'murk', name: 'Murky Water', text: 'Comebacks stay blurred at first' },
    win: 'Down you go, lad. Mind the eels.', lose: 'I seem to have sprung a leak.' },
  { id: 'zephyrine', name: 'Madame Zephyrine', job: 'Fortune teller', color: '#e6a8ff', home: 'bridge', nerve: 5, flair: 1,
    special: { id: 'shuffle', name: 'Shuffled Fate', text: 'Comebacks change places halfway' },
    win: 'I would say I told you so, but I told you so.', lose: 'I saw this coming. I had hoped to be wrong.' },
  { id: 'agnes', name: 'Iron Agnes', job: 'Gunsmith', color: '#ff8f70', home: 'volcano', nerve: 3, flair: 2,
    special: { id: 'broadside', name: 'Broadside', text: 'Drives the rival back two steps' },
    win: 'That is you hammered flat, love.', lose: 'Misfire. Give me a minute.' },
  { id: 'vane', name: 'Count Lazlo Vane', job: 'Ruined nobleman', color: '#f4a6c0', home: 'ballroom', nerve: 3, flair: 3,
    special: { id: 'riposte', name: 'Backhanded Compliment', text: 'The Count holds his ground even if answered' },
    win: 'Do see yourself out. The servants have all left.', lose: 'This never happened. I have people for that.' },
  { id: 'otto', name: 'Eight-Arm Otto', job: 'Octopus of fortune', color: '#ffa4e0', home: 'whalebone', nerve: 2, flair: 4,
    special: { id: 'ink', name: 'Ink Cloud', text: 'Words are blotted out of every comeback' },
    win: 'I would clap, but we would be here all night.', lose: 'Two hearts broken. One to go.' },
  { id: 'nell', name: 'Nell Pockets', job: 'Trainee pirate, first day', color: '#c8e87a', home: 'harbour', nerve: 3, flair: 3,
    special: { id: 'squall', name: 'Pop Quiz', text: 'Half the time to answer' },
    win: 'I won? I won! Does anybody have a pen?', lose: 'That is fine. The handbook has a whole chapter on this.' },
  { id: 'hester', name: 'Dame Hester', job: 'Retired sword master, keen gardener', color: '#ffb3a0', home: 'beach', nerve: 4, flair: 2,
    special: { id: 'riposte', name: 'Old Habits', text: 'Hester holds her ground even if answered' },
    win: 'Lovely. Now, about that weeding.', lose: 'Well done, dear. I shall put the kettle on.' },
  { id: 'marrow', name: 'Jack Marrow', job: 'Dead since last century', color: '#9dffce', home: 'lighthouse', nerve: 4, flair: 4,
    special: { id: 'dread', name: 'Dead Silence', text: 'Comebacks appear one at a time' },
    win: 'Welcome aboard. The hours are long.', lose: 'You cannot be serious. I was already dead.' },
];

/** The training machine, met only in practice. It reads insults from cards written by everybody. */
export const TRAINER = { id: 'engine', name: 'The Bickering Engine', job: 'Training machine', color: '#ffe08a', home: 'loft', nerve: 3, flair: 3,
  special: { id: 'shuffle', name: 'Jammed Gears', text: 'Comebacks change places halfway' },
  breakdowns: ['Out of order. Please kick this machine and try again.', 'Ow. Ow. Ow. Is anybody going to pick up my head?', 'Congratulations. You have beaten a boiler. Tell your friends.', 'The parrot would like a word with you about overtime.'],
  gloats: ['Lesson over. Please insert dignity and try again.', 'You have been beaten by a bucket. Certificates are at the door.', 'Your score is: oh dear. Resetting, out of pity.', 'The parrot says it was not even pedalling.'] };

/** Find a pirate, or the training machine, by id. */
export const pirate = (id) => (id === TRAINER.id ? TRAINER : PIRATES.find((p) => p.id === id));
