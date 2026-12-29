// Search-engine content shared by the app (client) and the build step that writes
// a ready-made HTML page for every route (vite.config.js → seoPrerender).
export const SITE = "https://www.aceitgalaxy.com";

// Title (≈50–60 characters) and description (≈150–160) for each route.
export const PAGE_META = {
  "/":          { title: "Ace It Galaxy — Free AI Study Tools for Students", description: "Free AI study tools in one place: flashcard generator, AI notes, mind maps, an AI study assistant, planner and live study rooms. No paywalls, built for students." },
  flashcards:   { title: "Free AI Flashcard Generator from Notes & PDFs | Ace It Galaxy", description: "Turn notes, PDFs or photos of your textbook into flashcards in seconds with AI. Study with spaced repetition, quizzes and matching. A free Quizlet alternative." },
  notes:        { title: "AI Note Taker for Students — Free | Ace It Galaxy", description: "Record lectures, upload slides or paste notes and AI turns them into clean, organized study notes you can review or turn into flashcards. Free for students." },
  brainmap:     { title: "Free Mind Map Maker for Studying | Brain Map Online", description: "Make a mind map online for free. Connect ideas, let AI branch out a topic for you, and attach flashcard decks to any node so you can study straight from the map." },
  simplifier:   { title: "AI Text Simplifier & Summarizer — Free | Ace It Galaxy", description: "Paste a hard reading or a YouTube video's transcript and get a clear, simple explanation, summary or key terms at your reading level. Free AI text simplifier for students." },
  tracker:      { title: "Free Student Calendar & Assignment Tracker | Ace It Galaxy", description: "Track assignments, exams and due dates for every class in one free student planner. Snap a syllabus and AI adds the deadlines for you." },
  assistant:    { title: "Free AI Study Assistant & Tutor | Ace It Galaxy", description: "Meet Ace, a free AI study buddy that explains concepts, quizzes you, builds study plans and keeps you on track. Made for high school and college students." },
  studybuddy:   { title: "Study With Friends Online: Free Video Study Rooms | Ace It Galaxy", description: "Start a free online study room, invite your friends or classmates, and study together on video with a shared focus timer, chat and the same PDF on everyone's screen." },
  coursehub:    { title: "Course Organizer for Students — Free | Ace It Galaxy", description: "Keep every class's syllabus and materials in one place, then let AI turn them into flashcards, brain maps and notes. A free course hub for students." },
  journal:      { title: "Study Journal for Students — Free | Ace It Galaxy", description: "Reflect on what you learned, track your mood and progress, and build better study habits with a free guided student journal." },
  settings:     { title: "Settings | Ace It Galaxy", description: "Manage your Ace It Galaxy account.", noindex: true },
  privacy:      { title: "Privacy Policy | Ace It Galaxy", description: "How Ace It Galaxy collects, uses and protects student data. We never sell your data or show ads." },
  terms:        { title: "Terms of Service | Ace It Galaxy", description: "The rules for using Ace It Galaxy, the free AI study platform for students." },
};

// Shown on the landing page and marked up for Google (FAQPage).
export const LANDING_FAQS = [
  { q: "Is Ace It Galaxy really free?", a: "Yes. Every study tool is free to use, with no ads. AI features have a daily limit so the site can stay free for everyone." },
  { q: "Is Ace It Galaxy a free Quizlet alternative?", a: "Yes. You can make flashcards by hand or let AI build a deck from your notes, study with spaced repetition, and browse decks other students shared, all free." },
  { q: "What can I make flashcards from?", a: "Paste notes or a textbook passage, upload a PDF, or snap a photo. AI turns it into a study-ready deck in seconds." },
  { q: "Who is Ace It Galaxy for?", a: "High school and college students (13 and up) who want one place for flashcards, notes, mind maps, planning and an AI study assistant." },
  { q: "Do I need to make an account?", a: "You can look around without one. A free account saves your work and syncs it across your phone and computer, and is needed for AI features." },
  { q: "Can I use it on my phone?", a: "Yes. Ace It Galaxy works in any phone browser, and you can add it to your home screen so it opens like an app." },
];

export const SEO_CONTENT = {
  flashcards: {
    name: "Flash Cards", color: "#C8B8FF", kicker: "AI FLASHCARDS",
    h1: "Free AI Flashcard Generator",
    tagline: "Turn any notes, textbook chapter, or PDF into a complete flashcard deck in seconds — then study it with spaced repetition until it sticks. No card limits, no paywalls, free for students.",
    intro: [
      "Making flashcards by hand can take longer than studying them. The Ace It Galaxy flashcard generator does that part for you: paste your notes, upload a PDF or lecture slides, or snap a photo of a textbook page, and AI writes clear question-and-answer cards from it in seconds. You can edit any card, add your own, or build a deck from scratch.",
      "Then the studying part. Spaced repetition brings back the cards you miss more often, so your time goes to what you don't know yet. When you want to mix it up, switch to multiple choice, true or false, matching, a timed round, or written answers that AI grades for you.",
      "It works in any browser on your phone, tablet or laptop, and your decks sync everywhere when you sign in. Students use it as a free Quizlet alternative for everything from vocabulary and AP exams to anatomy, nursing and law school."
    ],
    uses: ["Turning a whole chapter or lecture into a deck the night before a test", "Vocabulary for languages, biology, chemistry and history", "AP, SAT, MCAT, NCLEX and bar exam review", "Studying on your phone between classes", "Sharing a deck with your study group"],
    features: [
      { t: "Generate decks instantly", d: "Paste text, upload a PDF, or add photos of your pages and AI writes accurate question-and-answer cards for you. No more typing decks by hand." },
      { t: "Spaced repetition and quiz modes", d: "Cards you miss come back more often. Switch to multiple choice, true or false, matching, timed rounds or AI-graded written answers anytime." },
      { t: "Organized by class", d: "Group decks into folders by course, browse free decks other students shared, and pull decks into brain maps whenever you need them." },
    ],
    steps: [
      { t: "Add your material", d: "Paste notes, upload a PDF, or snap a photo of your textbook." },
      { t: "AI builds the deck", d: "A full set of study-ready cards appears in seconds. Edit anything you like." },
      { t: "Study until mastered", d: "Quiz yourself with spaced repetition and watch your mastery climb." },
    ],
    faqs: [
      { q: "Is the flashcard generator really free?", a: "Yes. Making and studying flashcards is free, with no card limits or ads. AI features have a fair daily limit so the site can stay free for everyone." },
      { q: "Can I make flashcards from a PDF?", a: "Yes. Upload a PDF, lecture slides, or a photo of your notes or textbook, and AI turns it into a deck of flashcards in seconds." },
      { q: "Is this a good free alternative to Quizlet?", a: "Many students use it that way. You can make cards by hand or let AI build them, study with spaced repetition and quiz modes, and browse decks other students shared, all free." },
      { q: "How does spaced repetition work?", a: "Cards you get wrong come back sooner and cards you know well come back less often. Reviewing right before you'd forget is one of the most effective ways to remember things long term." },
      { q: "Does it work on my phone?", a: "Yes. It runs in any phone browser, and you can add it to your home screen so it opens like an app. Your decks sync between your phone and computer." },
      { q: "Do I need an account?", a: "You can look around without one. A free account saves your decks, syncs them across devices, and unlocks the AI flashcard generator." },
    ],
  },
  notes: {
    name: "Notes", color: "#F0D080", kicker: "AI NOTES",
    h1: "AI Note-Taking for Students",
    tagline: "Record lectures, upload slides, or paste your own notes and let AI turn them into clean, organized study notes — structured, summarized, and ready to review.",
    features: [
      { t: "Record & transcribe lectures", d: "Capture a lecture live and get an organized transcript you can actually study from." },
      { t: "Clean up any input", d: "Messy notes, slides, or uploads become clear, structured study notes automatically." },
      { t: "Send notes to flashcards", d: "Turn any note into a flashcard deck with one click and study it right away." },
    ],
    steps: [
      { t: "Capture anything", d: "Record, upload, or paste your material." },
      { t: "AI organizes it", d: "Everything becomes clean, structured notes." },
      { t: "Review and reuse", d: "Study your notes or turn them into cards." },
    ],
    faqs: [
      { q: "Is it free?", a: "Yes — AI note-taking is free for students on Ace It Galaxy, with no subscription." },
      { q: "Can it record and transcribe lectures?", a: "Yes. Record a lecture in the app and AI turns it into organized notes you can review later." },
      { q: "Can I turn notes into flashcards?", a: "Absolutely — send any note straight to the flashcard generator in one click." },
    ],
  },
  brainmap: {
    name: "Brain Map", color: "#F0A8C0", kicker: "BRAIN MAP",
    h1: "Free Online Mind Map Maker",
    tagline: "Build visual mind maps that connect ideas and reveal the big picture. Attach flashcard decks to any node and study straight from the map.",
    intro: [
      "Some subjects make more sense as a picture than a list. A brain map (also called a mind map or concept map) puts your main topic in the middle and branches out to the ideas connected to it, so you can see how everything fits together before an exam or while planning an essay.",
      "On Ace It Galaxy you can build a map by hand, or let AI branch out a topic for you and then edit it. What makes it different from other mind map makers is that it's connected to your flashcards: attach a deck to any node and study that concept without leaving the map.",
      "Maps are free with unlimited nodes, work with touch and pinch-to-zoom on phones and tablets, and save to your account so you can pick up where you left off on any device."
    ],
    uses: ["Seeing how a whole unit connects before a test", "Planning essays, papers and presentations", "Breaking a big topic into smaller pieces to study", "Linking concepts to the flashcards that test them", "Brainstorming a project with a clear structure"],
    features: [
      { t: "Unlimited nodes & nesting", d: "Branch out as far as your subject goes. There's no limit on how big or how deep your map gets." },
      { t: "AI branches out a topic", d: "Stuck on where to start? Let AI suggest the main ideas under any node, then keep, edit or delete them." },
      { t: "Attach decks to concepts", d: "Pin a flashcard deck to any node and study a topic without leaving the map. Works on phone, tablet and laptop." },
    ],
    steps: [
      { t: "Start a central idea", d: "Drop your main topic in the middle." },
      { t: "Branch out concepts", d: "Add ideas yourself or let AI suggest them, and connect what's related." },
      { t: "Attach decks and study", d: "Pin flashcards to nodes and review straight from the map." },
    ],
    faqs: [
      { q: "Is the mind map maker free?", a: "Yes. Building brain maps is free for students, with unlimited nodes and no ads." },
      { q: "What's the difference between a brain map, a mind map and a concept map?", a: "They're closely related. A mind map branches out from one central idea, and a concept map shows how many ideas connect to each other. Brain Map lets you do either: start from one topic and link anything that's related." },
      { q: "Can AI make a mind map for me?", a: "AI can branch out any topic into its main ideas to get you started. You stay in control and can edit, move or delete anything." },
      { q: "Can I attach flashcards to a node?", a: "Yes. Attach any deck to any concept and study it directly from your map." },
      { q: "How do mind maps help you study?", a: "They help you see the big picture and how ideas connect, which makes material easier to understand and remember than reading notes in a straight line." },
      { q: "Does it work on a phone or tablet?", a: "Yes. The map supports touch and pinch-to-zoom, so it works on any device, and your maps sync when you sign in." },
    ],
  },
  simplifier: {
    name: "Text Simplifier", color: "#6ED9B8", kicker: "TEXT SIMPLIFIER",
    h1: "AI Text Simplifier & YouTube Summarizer",
    tagline: "Paste a dense passage or a YouTube video's transcript and get a clear, structured version you can actually understand, at the reading level that works for you.",
    features: [
      { t: "Simplify any passage", d: "Turn confusing academic text into plain language without losing the meaning." },
      { t: "Summarize YouTube videos", d: "Drop in a video link and paste its transcript to get a structured summary of what it covers." },
      { t: "Adjustable reading level", d: "Choose how simple you want it — from quick overview to detailed breakdown." },
    ],
    steps: [
      { t: "Paste text or a transcript", d: "Add any passage, or a YouTube link with its transcript." },
      { t: "AI simplifies it", d: "Get a clear, structured version in seconds." },
      { t: "Read and understand", d: "Study it at a level that makes sense to you." },
    ],
    faqs: [
      { q: "Is it free?", a: "Yes — the text simplifier is free for students on Ace It Galaxy." },
      { q: "Does it work on YouTube videos?", a: "Yes. Paste the YouTube link and the video's transcript (click Show transcript on YouTube and copy it), and AI returns a structured summary of the video." },
      { q: "Can I change how simple the output is?", a: "Yes — pick a reading level so the result matches how much detail you want." },
    ],
  },
  tracker: {
    name: "Calendar", color: "#7FB8F0", kicker: "CALENDAR",
    h1: "Free Student Calendar & Assignment Tracker",
    tagline: "Your planner, calendar, and to-do list in one place. Track assignments, deadlines, and exams so nothing slips through the cracks.",
    features: [
      { t: "Every deadline in one view", d: "See all your assignments and due dates across every class at a glance." },
      { t: "Calendar + to-do together", d: "Plan on a calendar and check items off a list in the same place." },
      { t: "Never miss an assignment", d: "Keep due dates front and center so nothing sneaks up on you." },
    ],
    steps: [
      { t: "Add your assignments", d: "Enter due dates for every class." },
      { t: "See what's due", d: "View everything on a calendar or list." },
      { t: "Check it off", d: "Mark work done and stay ahead." },
    ],
    faqs: [
      { q: "Is the planner free?", a: "Yes — the student planner and assignment tracker are free on Ace It Galaxy." },
      { q: "Can I see a calendar view?", a: "Yes. Your assignments show up on a calendar and as a to-do list." },
      { q: "Does it sync across devices?", a: "With a free account, your tracker syncs everywhere you log in." },
    ],
  },
  assistant: {
    name: "Personal Assistant", color: "#90C8F8", kicker: "PERSONAL ASSISTANT",
    h1: "Your Personal AI Study Assistant",
    tagline: "An AI tutor that knows what you're working on. Ask questions, build study plans, and get help staying on track across every tool in the platform.",
    features: [
      { t: "Answers your questions", d: "Get clear explanations for anything you're studying, any time." },
      { t: "Builds study plans", d: "Tell it your goals and it maps out what to study and when." },
      { t: "Knows your work", d: "It sees your decks, notes, and coursework, so its help is actually about your classes." },
    ],
    steps: [
      { t: "Ask anything", d: "Bring a question, a topic, or a goal." },
      { t: "Get a plan", d: "Receive a personalized study plan or answer." },
      { t: "Stay on track", d: "Check in across every app as you go." },
    ],
    faqs: [
      { q: "Is it free?", a: "Yes — your AI study assistant is free for students on Ace It Galaxy." },
      { q: "How is it different from a generic chatbot?", a: "It's connected to your own decks, notes, and coursework, so its answers and study plans are tailored to what you're actually studying." },
      { q: "Can it build me a study plan?", a: "Yes. Share your goals and deadlines and it will lay out a plan to get you there." },
    ],
  },
  studybuddy: {
    name: "Study Buddy", color: "#FFA8D0", kicker: "STUDY BUDDY",
    h1: "Study With Friends Online",
    tagline: "Start a free video study room, invite your friends or classmates, and study together with a shared focus timer, chat and the same notes on everyone's screen.",
    intro: [
      "Studying alone makes it easy to drift. Study Buddy gives you a free online study room where you and your friends or classmates can study together on video from anywhere, whether you're cramming for the same test or just keeping each other on track.",
      "Everyone in the room runs the same focus timer, so you can all work in rounds (like 25 minutes on, 5 minutes off) and take breaks together. Share a PDF or notes so the whole group is looking at the same page, chat without unmuting, and share your screen to walk through a problem.",
      "Lots of students find it easier to focus when someone else is studying alongside them, even if they're working on different things. That's sometimes called body doubling, and it's exactly what a virtual study room is for. Rooms are free: create a private room in a click and share its code with your group."
    ],
    uses: ["Studying for the same exam with classmates", "Group projects and going over homework together", "Keeping each other focused with a shared timer", "Late-night study sessions with friends in other cities", "Explaining a tricky problem by sharing your screen"],
    features: [
      { t: "Video study rooms", d: "Jump on camera with friends or classmates and study together from anywhere. Free, with up to six people in a room." },
      { t: "Shared focus timer", d: "Run the same study and break timer for the whole room so everyone stays on rhythm." },
      { t: "Share notes, chat and screens", d: "Open the same PDF for the group, chat quietly, and share your screen to explain something." },
    ],
    steps: [
      { t: "Start a room", d: "Create a study room in one click and give it a subject." },
      { t: "Invite your group", d: "Share the room code with friends or classmates." },
      { t: "Study together", d: "Turn on video, start the shared timer, and focus as a group." },
    ],
    faqs: [
      { q: "Is it free?", a: "Yes. Study rooms are free for students on Ace It Galaxy." },
      { q: "How many people can join a room?", a: "Up to six people can study together in a single room." },
      { q: "How do I study with friends online?", a: "Create a private room, share the code with your friends, and start the shared timer. You'll see each other on video, can chat, and can open the same notes." },
      { q: "Can we share documents?", a: "Yes. Open a shared PDF or notes so everyone sees the same material, or share your screen." },
      { q: "What is body doubling?", a: "It's working alongside another person, even on different tasks, which many people find makes it easier to start and stay focused. A video study room is an easy way to do it online." },
      { q: "Is it safe?", a: "You choose who joins. Private rooms open only with a code you share, and public rooms are for adults 18 and up. The host can remove anyone, and anyone can report a message, which our team reviews." },
    ],
  },
  coursehub: {
    name: "Course Hub", color: "#6ED9B8", kicker: "COURSE HUB",
    h1: "Organize All Your Course Materials in One Place",
    tagline: "Upload your syllabus and course materials once and keep them organized in folders. Then send any document straight to your flashcards, notes, or the text simplifier.",
    features: [
      { t: "Unlimited nested folders", d: "Organize every class, unit, and topic exactly how your courses are structured." },
      { t: "Upload anything", d: "Add PDFs, photos, pasted text, links, or record a lecture that turns into text as you speak. It all lives in one hub." },
      { t: "Send to any tool", d: "Push a document into flashcards, notes, or the simplifier in one click." },
    ],
    steps: [
      { t: "Upload your syllabus", d: "Add your course files and materials." },
      { t: "Organize it", d: "Sort everything into folders by unit, week or topic." },
      { t: "Study from one hub", d: "Send materials to any study tool instantly." },
    ],
    faqs: [
      { q: "Is Course Hub free?", a: "Yes — organizing your courses is free for students on Ace It Galaxy." },
      { q: "What can I upload?", a: "PDFs, photos, text files, pasted text, links, and recorded lectures (transcribed as you speak) all live together in one hub." },
      { q: "Can I send materials to other tools?", a: "Yes. Push any document to flashcards, notes, or the text simplifier in one click." },
    ],
  },
  journal: {
    name: "Journal", color: "#E8C4F0", kicker: "JOURNAL",
    h1: "A Reflection Journal for Students",
    tagline: "Reflect on what you've learned, track your progress, and build the habit of thinking deeply about your studies — with gentle AI prompts whenever you want them.",
    features: [
      { t: "Reflection prompts", d: "Optional AI prompts help you think through what you learned each day." },
      { t: "Track your progress", d: "Look back over time and see how far you've come." },
      { t: "Private and yours", d: "Your journal is personal — write freely and keep it to yourself." },
    ],
    steps: [
      { t: "Write a reflection", d: "Jot down what you learned or struggled with." },
      { t: "Look back", d: "Revisit past entries and see your growth." },
      { t: "Build the habit", d: "Make deep thinking part of how you study." },
    ],
    faqs: [
      { q: "Is the journal free?", a: "Yes — the student journal is free on Ace It Galaxy." },
      { q: "Is my journal private?", a: "Yes. Your entries are personal to your account and aren't shared." },
      { q: "Do I have to write every day?", a: "Not at all — journal whenever it helps. The prompts are there when you want them." },
    ],
  },
};

// Course Hub, Journal and Personal Assistant are hidden for now; their pages redirect home (vercel.json).
export const SEO_APP_ORDER = ["flashcards","notes","brainmap","simplifier","tracker","studybuddy"];
