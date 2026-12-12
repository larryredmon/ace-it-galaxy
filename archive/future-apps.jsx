// ARCHIVE — not imported anywhere, so it never ships to the site.
// Landing-page content for apps that were removed for now (Ace Academy, Universe,
// Earth's Record, Career Compass, Studio, Flow, Mental Health, etc.) plus the
// shared AppLanding page that displayed them. Saved from src/App.jsx on 2026-12-08
// so these ideas are easy to bring back later. To restore an app, move its config
// back into App.jsx and add it to PLANETS.
/* eslint-disable */
// ─── App Configs & Shared Landing ───────────────────────────────────────────

const APP_CONFIGS = {
  notes: {
    badge: "AI Lecture Assistant",
    headline: ["Ace It", "Notes."],
    highlight: 1,
    sub: "Record any lecture, class, or meeting and watch it transform into organized notes, flashcards, and quizzes — automatically. Never miss a concept again.",
    cta: "Start Recording",
    stats: [{ value:"500K+", label:"Lectures Captured" },{ value:"98%", label:"Transcription Accuracy" },{ value:"10×", label:"Faster Note-Taking" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"⬡", title:"Live Transcription",       desc:"Real-time speech-to-text captures every word as your professor speaks — with speaker detection and noise filtering." },
      { icon:"✦", title:"Instant Flashcards",        desc:"Highlight any sentence in your transcript and instantly convert it into a flashcard ready to study." },
      { icon:"⟡", title:"AI Lecture Summaries",     desc:"Get a clean, structured summary of any lecture in seconds. Key points, definitions, and takeaways organized automatically." },
      { icon:"◈", title:"Ask About Your Lecture",   desc:"Type any question about what was said in class and get a precise answer pulled directly from the recording." },
      { icon:"◎", title:"Auto Quiz Generation",     desc:"Notes auto-generates quiz questions from your lecture so you can test yourself immediately after class." },
      { icon:"⊕", title:"Cross-App Linking",        desc:"Automatically links lecture content to your Flashcard decks, Encyclopedia entries, and Academy courses." },
    ],
    steps: [
      { num:"01", title:"Record Your Lecture",   desc:"Hit record before class starts. Notes captures audio, filters noise, and transcribes in real time." },
      { num:"02", title:"Highlight & Extract",   desc:"Click any word for a definition. Highlight sentences to create flashcards, notes, or summaries instantly." },
      { num:"03", title:"Study From It",         desc:"Use AI-generated quizzes, flashcard decks, and summaries to turn one lecture into a full study session." },
    ],
  },
  academy: {
    badge: "AI-Powered Education",
    headline: ["Ace It", "Academy."],
    highlight: 1,
    sub: "A complete AI school — from elementary through college. Adaptive lessons, cinematic learning, and personalized paths that replace traditional studying with something far more powerful.",
    cta: "Start Learning",
    stats: [{ value:"500+", label:"Subjects & Courses" },{ value:"K–College", label:"All Grade Levels" },{ value:"92%", label:"Completion Rate" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"◎", title:"AI Teacher Avatar",       desc:"Your personal AI teacher explains concepts clearly, answers follow-up questions, and adapts to your learning style in real time." },
      { icon:"⟡", title:"Cinematic Learning",      desc:"Instead of reading textbooks, watch AI-generated story-based lessons. History, science, and literature come alive as interactive episodes." },
      { icon:"◈", title:"Adaptive Learning Path",  desc:"The system detects your strengths and weaknesses and builds a custom curriculum that focuses your time where it matters most." },
      { icon:"✦", title:"Textbook Integration",    desc:"Upload or select your textbook and Academy teaches chapter by chapter — with video breakdowns, quizzes, and auto-generated flashcards." },
      { icon:"⬡", title:"Virtual Labs & Sims",     desc:"Explore interactive labs, real-world simulations, and roleplay scenarios that make abstract concepts click immediately." },
      { icon:"⊕", title:"Knowledge Graph Learning", desc:"Every concept links to related ideas across subjects. Pull on one thread and discover how everything connects." },
    ],
    steps: [
      { num:"01", title:"Pick Your Subject",     desc:"Choose from hundreds of courses or upload your own syllabus. Academy builds a custom learning path just for you." },
      { num:"02", title:"Learn Your Way",        desc:"Watch lessons, interact with simulations, complete AI-generated quizzes, and go as fast or slow as you need." },
      { num:"03", title:"Master & Advance",      desc:"Track your mastery score per subject. Earn completions, generate flashcard decks, and move through your curriculum with confidence." },
    ],
  },
  studio: {
    badge: "Real-World Skills",
    headline: ["Ace It", "Studio."],
    highlight: 1,
    sub: "Learn the skills school never taught you. Music production, car mechanics, investing, creative arts, and hundreds more — with AI coaching every step of the way.",
    cta: "Explore Skills",
    stats: [{ value:"200+", label:"Skill Courses" },{ value:"50K+", label:"Active Learners" },{ value:"Project-Based", label:"Learning Style" },{ value:"4.8★", label:"User Rating" }],
    features: [
      { icon:"◈", title:"Skill Tree Explorer",    desc:"Discover what you can learn next. An interactive skill map shows every path from beginner to expert across any discipline." },
      { icon:"⟡", title:"AI Skill Coach",         desc:"Your personal AI mentor reviews your work, gives specific feedback, and pushes you toward mastery at your own pace." },
      { icon:"✦", title:"Project-Based Learning", desc:"Don't just watch — build. Every course includes real hands-on projects you complete and add to your skill portfolio." },
      { icon:"◎", title:"Certification Paths",    desc:"Earn skill certificates as you progress. Track every credential and show the world what you've mastered." },
      { icon:"⬡", title:"Creator Marketplace",    desc:"Experts and instructors upload their own courses. Find niche skills taught by people who've actually done it." },
      { icon:"⊕", title:"Skill Discovery Quiz",   desc:"Not sure where to start? Take a 2-minute quiz and Studio recommends a personalized learning path based on your goals." },
    ],
    steps: [
      { num:"01", title:"Discover Your Skill",   desc:"Browse the skill tree or take the discovery quiz. Find something you've always wanted to learn." },
      { num:"02", title:"Learn by Building",     desc:"Follow step-by-step modules, complete projects, and get AI feedback on your actual work." },
      { num:"03", title:"Earn & Showcase",        desc:"Build your skill portfolio, earn certifications, and share your work with the Studio community." },
    ],
  },
  universe: {
    badge: "AI Knowledge Encyclopedia",
    headline: ["Ace It", "Universe."],
    highlight: 1,
    sub: "Replace fragmented web searching with one verified, AI-powered knowledge hub. Deep dive any topic, check facts automatically, and watch knowledge connect across every field of human understanding.",
    cta: "Explore the Universe",
    stats: [{ value:"10M+", label:"Topics Indexed" },{ value:"99%", label:"Source Verified" },{ value:"AI-Powered", label:"Research Engine" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"⟡", title:"AI Research Assistant",    desc:"Ask any question and get a comprehensive, cited answer in seconds — not ten browser tabs. Compare theories, summarize papers, explain complex ideas." },
      { icon:"✦", title:"Truth Probability Scoring", desc:"Every piece of information is scored for credibility. Bias detection and source ratings help you know what to trust." },
      { icon:"◈", title:"Knowledge Graph Explorer",  desc:"See how every idea connects to every other. Pull on one concept and the Universe shows you the web of related knowledge." },
      { icon:"⬡", title:"Interactive Timelines",     desc:"Any historical, scientific, or cultural topic rendered as an interactive visual timeline. Watch knowledge unfold like a story." },
      { icon:"◎", title:"Deep Topic Dives",          desc:"Structured knowledge hubs on every major subject — science, history, culture, philosophy, and more — curated by AI and verified experts." },
      { icon:"⊕", title:"Scenario Engine",           desc:"Simulate historical events, scientific outcomes, and economic systems. Ask 'What if Rome never fell?' and watch the scenario unfold." },
    ],
    steps: [
      { num:"01", title:"Search Any Topic",     desc:"Type any question or subject — from quantum mechanics to ancient civilizations. The Universe finds the best verified information instantly." },
      { num:"02", title:"Explore the Graph",    desc:"Follow the knowledge graph wherever it leads. Every answer opens new connections across subjects you never expected to link." },
      { num:"03", title:"Save & Study",         desc:"Bookmark discoveries, add your notes, generate flashcards from what you learn, and build your personal knowledge library." },
    ],
  },
  earthrecord: {
    badge: "Global Historical Archive",
    headline: ["Ace It", "Earth's Record."],
    highlight: 1,
    sub: "The complete, tamper-resistant record of human history, culture, and knowledge — from ancient civilizations to today. Every perspective. Every culture. Preserved forever.",
    cta: "Open the Record",
    stats: [{ value:"1B+", label:"Facts Archived" },{ value:"200+", label:"Cultures Documented" },{ value:"10,000+", label:"Historical Events" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"◉", title:"Interactive Timeline",      desc:"Navigate all of human history on a visual timeline. Zoom into any era, region, or civilization and explore events in full context." },
      { icon:"⟡", title:"Anti-Manipulation Tools",  desc:"Every entry has version history, bias detection, and political influence alerts. Truth is protected by design." },
      { icon:"◈", title:"Global Cultural Archives",  desc:"Indigenous knowledge, oral histories, and cultural traditions from every civilization — preserved and searchable." },
      { icon:"✦", title:"Myth vs Science Toggle",    desc:"Explore any topic through both a cultural/mythological lens and a scientific lens. Understand how stories and facts coexist." },
      { icon:"⬡", title:"Peer-Verified Sources",    desc:"Academics, researchers, and expert contributors submit and review content. Every fact has a credibility score and source trail." },
      { icon:"⊕", title:"Living Story Timelines",   desc:"History isn't static. Living timelines update as new discoveries emerge, with annotations showing how understanding has evolved." },
    ],
    steps: [
      { num:"01", title:"Choose an Era or Culture",  desc:"Start with a time period, civilization, or region. The Record pulls together everything known about it." },
      { num:"02", title:"Explore All Perspectives",  desc:"See historical events from multiple cultural viewpoints. Understand causes, consequences, and the human stories behind them." },
      { num:"03", title:"Contribute & Connect",      desc:"Add verified knowledge, link events across timelines, and help preserve the world's collective memory for future generations." },
    ],
  },
  careercompass: {
    badge: "Life & Career Planning",
    headline: ["Ace It", "Career Compass."],
    highlight: 1,
    sub: "Map your path from where you are to where you want to be. Discover careers, identify skill gaps, track certifications, and get AI-powered guidance at every step of your professional journey.",
    cta: "Find My Direction",
    stats: [{ value:"95%", label:"Found Their Path" },{ value:"500+", label:"Career Paths Mapped" },{ value:"3.2×", label:"Faster Goal Reach" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"◇", title:"Career Path Mapper",    desc:"Tell Compass where you want to go and it maps every step — skills needed, education paths, certifications, timelines, and realistic milestones." },
      { icon:"⟡", title:"AI Career Advisor",     desc:"Get personalized career recommendations based on your skills, interests, and goals. Like having a career counselor available 24/7." },
      { icon:"◈", title:"Skill Gap Analysis",    desc:"See exactly which skills separate you from your target role — and get a learning plan to close every gap efficiently." },
      { icon:"✦", title:"Certification Tracker", desc:"Track every license, certification, and credential you're working toward. Progress bars, deadlines, and celebration when you finish." },
      { icon:"⬡", title:"Job Market Intelligence", desc:"Real-time data on in-demand skills, salary ranges, hiring trends, and emerging opportunities in your chosen field." },
      { icon:"⊕", title:"Career Roadmap Builder", desc:"Build a visual, time-stamped roadmap for your career. Set milestones, track financial projections, and stay on course." },
    ],
    steps: [
      { num:"01", title:"Define Your Target",   desc:"Tell Career Compass where you want to end up — any career, any industry. It builds your full path from here." },
      { num:"02", title:"Close the Gaps",       desc:"Work through recommended learning, earn certifications, and track every skill you add to your profile." },
      { num:"03", title:"Make Your Move",       desc:"Use your roadmap, resume feedback, and job market insights to go after the exact opportunities you've been building toward." },
    ],
  },
  assistant: {
    badge: "Your AI Guide",
    headline: ["Ace It", "Personal Assistant."],
    highlight: 1,
    sub: "The AI that follows you across every app on the platform. Ask anything, get organized, detect cognitive fatigue, and receive personalized coaching — all from one intelligent companion that knows how you learn.",
    cta: "Meet Your Assistant",
    stats: [{ value:"1M+", label:"Questions Answered" },{ value:"Cross-App", label:"Platform Integration" },{ value:"97%", label:"Clarity Rating" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"⊕", title:"Platform-Wide Intelligence",  desc:"Your assistant connects to all your apps — pulling flashcards, lecture notes, course progress, and study data into one conversation." },
      { icon:"✦", title:"Cognitive Fatigue Detection",  desc:"AI monitors your engagement patterns and alerts you when it detects burnout, suggesting breaks, adjustments, or gentler study modes." },
      { icon:"◈", title:"Personalized Study Coaching",  desc:"Get motivation coaching, custom study plans, and adaptive strategies based on your learning style, pace, and current goals." },
      { icon:"⬡", title:"Smart Scheduling",             desc:"Tell your assistant what you need to study and when you have time — it builds an optimized study schedule that actually fits your life." },
      { icon:"◎", title:"Concept Explainer",            desc:"Confused by anything from any subject? Your assistant explains it clearly, then offers examples, analogies, and practice questions." },
      { icon:"⟡", title:"Goal Tracking & Reminders",   desc:"Set learning goals and let your assistant hold you to them — with timely reminders, progress updates, and celebration when you hit milestones." },
    ],
    steps: [
      { num:"01", title:"Meet Your Assistant",    desc:"Tell it your goals, subjects, and learning style. It builds a profile of how you learn best." },
      { num:"02", title:"Study Smarter Together", desc:"Ask questions, get explanations, receive custom practice problems, and let it organize everything you're working on." },
      { num:"03", title:"Grow on Autopilot",      desc:"Your assistant learns from every session — getting better at knowing when to push, when to pause, and exactly what you need next." },
    ],
  },
  mentalhealth: {
    badge: "Emotional Wellness & Balance",
    headline: ["Ace It", "Mental Health."],
    highlight: 1,
    sub: "You can't pour from an empty cup. Built for students who push themselves hard, this app helps you manage stress, track your emotional health, and build the resilience to go the distance.",
    cta: "Start Your Practice",
    stats: [{ value:"80%", label:"Reduced Burnout" },{ value:"Daily", label:"Check-In System" },{ value:"21 Days", label:"Avg Habit Build" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"⬟", title:"Daily Mood Check-In",       desc:"A 60-second daily check-in that tracks your mood, energy, and stress over time. Spot patterns before burnout hits." },
      { icon:"⟡", title:"AI Emotional Companion",    desc:"Talk through what you're feeling with an empathetic AI that listens, reflects, and helps you reframe difficult thoughts." },
      { icon:"◈", title:"Cognitive Reframing Tools",  desc:"Guided exercises that help you challenge negative thought patterns and replace them with healthier, more balanced perspectives." },
      { icon:"✦", title:"Mindfulness & Breathing",   desc:"Science-backed breathing techniques, guided meditations, and mindfulness exercises designed specifically for student stress." },
      { icon:"◎", title:"Emotional Intelligence Training", desc:"Lessons on recognizing emotions, improving relationships, and building the self-awareness that high performers all share." },
      { icon:"⊕", title:"Therapist Handoff & Resources", desc:"When you need more than an app, we connect you. Emergency resources, therapist referrals, and crisis support — always available." },
    ],
    steps: [
      { num:"01", title:"Check In Daily",    desc:"Spend 60 seconds each day logging how you feel. Awareness is where everything begins." },
      { num:"02", title:"Practice & Reset",  desc:"Use guided sessions, journaling, and breathing exercises to process stress and restore your mental energy." },
      { num:"03", title:"Track & Thrive",    desc:"See your emotional patterns over time. Recognize what helps, what hurts, and how you're genuinely growing." },
    ],
  },
  flow: {
    badge: "Learning Style Optimization",
    headline: ["Ace It", "Flow."],
    highlight: 1,
    sub: "Your personal study optimization engine. Ace Flow detects how your brain works best, builds your ideal study environment, and eliminates the wasted time between sitting down and actually learning.",
    cta: "Find Your Flow",
    stats: [{ value:"500K+", label:"Sessions Optimized" },{ value:"2.4×", label:"Productivity Lift" },{ value:"40min", label:"Avg Deep Focus" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"⬢", title:"Learning Style Detection",  desc:"Flow studies how you interact with content across all apps and identifies whether you learn best visually, auditorially, by reading, or hands-on." },
      { icon:"⟡", title:"Burnout Detection",         desc:"AI tracks your engagement patterns, response times, and session length. When fatigue is detected, Flow adjusts your session before you hit a wall." },
      { icon:"◈", title:"Energy-Based Scheduling",   desc:"Map your peak focus hours and let Flow build study blocks around your natural energy curve instead of fighting it." },
      { icon:"✦", title:"Focus Sessions & Timers",   desc:"Distraction-free deep work sessions with ambient soundscapes, structured breaks, and streak tracking that build your focus stamina over time." },
      { icon:"◎", title:"ADHD & Neurodiverse Mode",  desc:"Chunked learning, reduced cognitive load, low-stimulation interface, and audio-first options designed for brains that work differently." },
      { icon:"⊕", title:"Knowledge Roadmaps",        desc:"Visual concept maps and learning roadmaps that show you not just what to study — but the most efficient order to study it in." },
    ],
    steps: [
      { num:"01", title:"Discover Your Style",   desc:"Flow profiles your learning style in the background across your first few sessions — no quiz required." },
      { num:"02", title:"Study in Your Optimal Zone", desc:"Follow Flow's customized session structure, timing, and format recommendations to eliminate wasted study time." },
      { num:"03", title:"Improve Every Week",    desc:"Flow gets smarter the more you use it. Your sessions become more efficient, your focus longer, and your retention higher." },
    ],
  },
  studybuddy: {
    badge: "AI Study Partner",
    headline: ["Ace It", "Study Buddy."],
    highlight: 1,
    sub: "Never study alone again. Study Buddy is your real-time AI companion — quiz you, explain concepts, keep you motivated, and celebrate every win alongside you.",
    cta: "Meet Your Buddy",
    stats: [{ value:"200K+", label:"Study Sessions" },{ value:"94%", label:"Motivation Rate" },{ value:"3×", label:"Retention Boost" },{ value:"4.9★", label:"User Rating" }],
    features: [
      { icon:"❋", title:"Live Q&A Sessions",      desc:"Your buddy quizzes you in real time, adapts to your answers, and zeroes in on what you don't know yet." },
      { icon:"✦", title:"Explain It Back",         desc:"Tell Study Buddy what you just learned — it listens, corrects, and reinforces your understanding." },
      { icon:"⟡", title:"Study Together Mode",    desc:"Invite a friend and study in sync. Your buddy facilitates, keeps score, and cheers you both on." },
      { icon:"◈", title:"Weak Spot Detector",     desc:"Study Buddy tracks every question you struggle with and automatically revisits them." },
      { icon:"◎", title:"Daily Challenges",        desc:"Short daily challenge sets keep knowledge fresh between study sessions — takes less than 5 minutes." },
      { icon:"⊕", title:"Progress Cheerleading",  desc:"Genuine encouragement, milestone celebrations, and streak rewards that actually make studying fun." },
    ],
    steps: [
      { num:"01", title:"Pick a Topic",       desc:"Tell Study Buddy what you're studying and it instantly becomes an expert on your material." },
      { num:"02", title:"Study Together",     desc:"Get quizzed, explain things back, ask questions. Your buddy adapts to your pace every step of the way." },
      { num:"03", title:"Grow Together",      desc:"Track your improvement session by session. The more you study together, the smarter your buddy gets about you." },
    ],
  },
  settings: {
    badge: "Platform Preferences",
    headline: ["Ace It", "Settings."],
    highlight: 1,
    sub: "Customize your entire Ace It experience — learning style, accessibility options, ADHD mode, notification preferences, and more. Make the platform work exactly the way your brain does.",
    cta: "Open Settings",
    stats: [{ value:"50+", label:"Customization Options" },{ value:"ADHD", label:"Friendly Mode" },{ value:"A11y", label:"Accessibility First" },{ value:"Your Way", label:"Learning Style" }],
    features: [
      { icon:null, title:"Learning Preferences",    desc:"Set your learning style (visual, audio, reading, hands-on), preferred study session length, and content difficulty level across all apps." },
      { icon:"✦", title:"ADHD & Neurodiverse Mode", desc:"Enable chunked learning, reduced cognitive load, focus timers, low-stimulation interface, and audio-first mode platform-wide." },
      { icon:"◈", title:"Accessibility Options",   desc:"Dyslexia-friendly fonts, adjustable text size, high-contrast mode, color blind modes, and screen reader optimization." },
      { icon:"⬡", title:"Notification Control",    desc:"Customize study reminders, streak alerts, achievement notifications, and AI assistant check-ins — on your schedule." },
      { icon:"◎", title:"Privacy & Data",          desc:"Control what data is saved, how your learning profile is built, and manage your account information with full transparency." },
      { icon:"⊕", title:"Platform Connections",    desc:"Manage which apps share data with each other, configure cross-app AI behavior, and set your personal assistant's communication style." },
    ],
    steps: [
      { num:"01", title:"Set Your Learning Style", desc:"Tell the platform how you learn best. Every app adjusts its format, pacing, and interface to match your style." },
      { num:"02", title:"Enable Accessibility",    desc:"Turn on any accessibility features you need. The platform is designed to work for every kind of learner." },
      { num:"03", title:"Control Your Experience", desc:"Fine-tune notifications, privacy, and app connections so the platform serves you — not the other way around." },
    ],
  },
};

// Shared landing page renderer for all apps except Flash Cards
function AppLanding({ planet, onBack }) {
  const cfg = APP_CONFIGS[planet.appId];
  const { color, glow, name, symbol } = planet;

  const words = cfg.headline.join(" ").split(" ");
  const allWords = cfg.headline.flatMap(line => line.split(" "));
  let wordCounter = 0;

  return (
    <div style={{
      position:"fixed", inset:0, background:"#06040E",
      fontFamily:"'DM Sans', sans-serif", overflowY:"auto", color:"#fff",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      <style>{`
        @keyframes alFadeUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes alShimmer { 0%,100%{opacity:0.5} 50%{opacity:1} }
        .al-reveal { animation: alFadeUp 0.55s ease both; }
        .al-feature:hover { transform:translateY(-3px)!important; }
        @keyframes ddFadeIn { from{opacity:0;transform:translateX(-50%) translateY(-6px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
        * { box-sizing:border-box; }
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
      `}</style>

      {/* NAV */}
      <nav style={{
        position:"sticky", top:0, zIndex:100,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        padding:"0 48px", height:64,
        background:"rgba(6,4,14,0.88)", backdropFilter:"blur(16px)",
        borderBottom:"1px solid rgba(255,255,255,0.05)",
      }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <button onClick={onBack} style={{
            background:"none", border:`1px solid rgba(255,255,255,0.1)`,
            borderRadius:4, padding:"6px 12px", cursor:"pointer",
            color:"rgba(255,255,255,0.4)", fontSize:11, fontFamily:"'DM Sans', sans-serif",
            letterSpacing:1, transition:"all 0.18s",
          }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.25)";e.currentTarget.style.color="#fff";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.1)";e.currentTarget.style.color="rgba(255,255,255,0.4)";}}
          >← Galaxy</button>
          <div style={{ width:1, height:18, background:"rgba(255,255,255,0.07)" }} />
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{
              width:28, height:28, borderRadius:"50%",
              background:`linear-gradient(135deg, ${glow}, ${color})`,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:13, color:"rgba(0,0,0,0.75)", fontFamily:"'Montserrat', sans-serif", fontWeight:800,
            }}>{symbol}</div>
            <span style={{ fontFamily:"'Montserrat', sans-serif", fontSize:14, fontWeight:700, letterSpacing:0.5 }}>
              <span style={{ color }}> Ace It</span> <span style={{ color: "rgba(255,255,255,0.85)" }}>{name}</span>
            </span>
          </div>
        </div>
        <div style={{ display:"flex", gap:28, alignItems:"center" }}>
          {Object.keys(NAV_LINKS).map(key => (
            <NavDropdown key={key} label={key} links={NAV_LINKS[key]} color={color} glow={glow} />
          ))}
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <button style={{
            background:"none", border:`1px solid ${color}55`,
            borderRadius:4, padding:"8px 18px", cursor:"pointer",
            color:`${color}cc`, fontSize:11, fontWeight:600,
            fontFamily:"'DM Sans', sans-serif", letterSpacing:1, transition:"all 0.18s",
          }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=color;e.currentTarget.style.color=color;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=`${color}55`;e.currentTarget.style.color=`${color}cc`;}}
          >Log In</button>
          <button style={{
            background:color, border:"none", borderRadius:4,
            padding:"8px 18px", cursor:"pointer", color:"rgba(0,0,0,0.85)",
            fontSize:11, fontWeight:700, fontFamily:"'Montserrat', sans-serif",
            letterSpacing:1, textTransform:"uppercase", transition:"all 0.18s",
            boxShadow:`0 4px 20px ${glow}44`,
          }}
            onMouseEnter={e=>{e.target.style.opacity="0.88";e.target.style.transform="translateY(-1px)";}}
            onMouseLeave={e=>{e.target.style.opacity="1";e.target.style.transform="none";}}
          >{cfg.cta}</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{
        minHeight:"calc(100vh - 64px)", display:"flex", alignItems:"center",
        justifyContent:"center", padding:"80px 48px", position:"relative", overflow:"hidden",
      }}>
        <div style={{ position:"absolute", width:700, height:700, borderRadius:"50%", background:`radial-gradient(circle, ${glow}0D 0%, transparent 70%)`, top:"5%", left:"-5%", pointerEvents:"none" }} />
        <div style={{ position:"absolute", width:400, height:400, borderRadius:"50%", background:`radial-gradient(circle, ${color}0A 0%, transparent 70%)`, bottom:"5%", right:"5%", pointerEvents:"none" }} />

        <div style={{ maxWidth:1100, width:"100%", display:"grid", gridTemplateColumns:"1fr 1fr", gap:80, alignItems:"center" }}>
          {/* Left copy */}
          <div>
            <div className="al-reveal" style={{ animationDelay:"0s", display:"inline-flex", alignItems:"center", gap:8, background:`${color}14`, border:`1px solid ${color}33`, borderRadius:20, padding:"5px 14px", marginBottom:28 }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:color, animation:"alShimmer 2s infinite" }} />
              <span style={{ fontSize:11, color:`${color}dd`, letterSpacing:2, textTransform:"uppercase", fontWeight:600 }}>{cfg.badge}</span>
            </div>

            <h1 className="al-reveal" style={{ animationDelay:"0.1s", fontFamily:"'Montserrat', sans-serif", fontSize:"clamp(34px,4.5vw,56px)", fontWeight:900, lineHeight:1.1, margin:"0 0 20px", letterSpacing:-1 }}>
              {cfg.headline.map((line, li) => (
                <span key={li}>
                  {line.split(" ").map((word, wi) => {
                    const isAceIt = word === "Ace" || word === "It";
                    return <span key={wi} style={{ color: li === 0 && isAceIt ? color : "inherit" }}>{word} </span>;
                  })}
                  {li < cfg.headline.length - 1 && <br />}
                </span>
              ))}
            </h1>

            <p className="al-reveal" style={{ animationDelay:"0.2s", fontSize:16, fontWeight:300, color:"rgba(255,255,255,0.42)", lineHeight:1.75, marginBottom:40, maxWidth:460 }}>
              {cfg.sub}
            </p>

            <div className="al-reveal" style={{ animationDelay:"0.3s", display:"flex", gap:12, flexWrap:"wrap" }}>
              <button style={{
                background:color, border:"none", borderRadius:6,
                padding:"14px 32px", cursor:"pointer", color:"rgba(0,0,0,0.85)",
                fontSize:13, fontWeight:700, fontFamily:"'Montserrat', sans-serif",
                letterSpacing:1.5, textTransform:"uppercase", transition:"all 0.2s",
                boxShadow:`0 6px 30px ${glow}44`,
              }}
                onMouseEnter={e=>{e.target.style.transform="translateY(-2px)";e.target.style.boxShadow=`0 10px 40px ${glow}66`;}}
                onMouseLeave={e=>{e.target.style.transform="none";e.target.style.boxShadow=`0 6px 30px ${glow}44`;}}
              >{cfg.cta} →</button>
              <button style={{
                background:"transparent", border:"1px solid rgba(255,255,255,0.1)",
                borderRadius:6, padding:"14px 32px", cursor:"pointer",
                color:"rgba(255,255,255,0.5)", fontSize:13, fontWeight:500,
                fontFamily:"'DM Sans', sans-serif", transition:"all 0.2s",
              }}
                onMouseEnter={e=>{e.target.style.borderColor="rgba(255,255,255,0.25)";e.target.style.color="#fff";}}
                onMouseLeave={e=>{e.target.style.borderColor="rgba(255,255,255,0.1)";e.target.style.color="rgba(255,255,255,0.5)";}}
              >Learn More</button>
            </div>

            <div className="al-reveal" style={{ animationDelay:"0.4s", display:"flex", alignItems:"center", gap:16, marginTop:40 }}>
              <div style={{ display:"flex" }}>
                {[color, glow, "#F0D080", "#88D8A8"].map((c,i) => (
                  <div key={i} style={{ width:26, height:26, borderRadius:"50%", background:`radial-gradient(circle at 35% 35%, ${c}, ${c}88)`, border:"2px solid #06040E", marginLeft:i===0?0:-7 }} />
                ))}
              </div>
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:"rgba(255,255,255,0.65)" }}>{cfg.stats[1].value} {cfg.stats[1].label.toLowerCase()}</div>
                <div style={{ fontSize:10, color:"rgba(255,255,255,0.22)", letterSpacing:0.5 }}>already using {name}</div>
              </div>
            </div>
          </div>

          {/* Right — decorative card */}
          <div className="al-reveal" style={{ animationDelay:"0.2s", display:"flex", flexDirection:"column", alignItems:"center", gap:20 }}>
            <div style={{
              width:320, height:200, borderRadius:12,
              background:`linear-gradient(135deg, ${glow}18, ${color}0A)`,
              border:`1px solid ${color}30`, borderTop:`2px solid ${color}`,
              display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
              gap:12, boxShadow:`0 24px 60px rgba(0,0,0,0.4), 0 0 80px ${glow}12`,
              position:"relative", overflow:"hidden",
            }}>
              <div style={{ position:"absolute", width:200, height:200, borderRadius:"50%", background:`radial-gradient(circle, ${glow}18 0%, transparent 70%)`, top:"-30%", right:"-10%", pointerEvents:"none" }} />
              <span style={{ fontSize:48, color, fontFamily:"'Montserrat', sans-serif", textShadow:`0 0 30px ${glow}` }}>{symbol}</span>
              <div style={{ fontFamily:"'Montserrat', sans-serif", fontSize:18, fontWeight:800, color:"#fff", letterSpacing:0.5 }}>{name}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.3)", letterSpacing:1 }}>{cfg.badge}</div>
            </div>
            <div style={{ display:"flex", gap:12, width:320 }}>
              {cfg.stats.slice(0,2).map(({value,label}) => (
                <div key={label} style={{
                  flex:1, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)",
                  borderRadius:8, padding:"14px 16px", textAlign:"center",
                }}>
                  <div style={{ fontFamily:"'Montserrat', sans-serif", fontSize:20, fontWeight:800, color }}>{value}</div>
                  <div style={{ fontSize:10, color:"rgba(255,255,255,0.28)", marginTop:3 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section style={{
        borderTop:"1px solid rgba(255,255,255,0.05)", borderBottom:"1px solid rgba(255,255,255,0.05)",
        background:"rgba(255,255,255,0.02)", padding:"36px 48px",
      }}>
        <div style={{ maxWidth:1100, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:24 }}>
          {cfg.stats.map(({value,label},i) => (
            <div key={label} className="al-reveal" style={{ animationDelay:`${i*0.08}s`, textAlign:"center" }}>
              <div style={{ fontFamily:"'Montserrat', sans-serif", fontSize:30, fontWeight:900, color, letterSpacing:-0.5 }}>{value}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.28)", marginTop:4, letterSpacing:1, textTransform:"uppercase" }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding:"96px 48px" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div className="al-reveal" style={{ textAlign:"center", marginBottom:60 }}>
            <div style={{ fontSize:10, fontWeight:600, letterSpacing:4, textTransform:"uppercase", color:`${color}99`, marginBottom:14 }}>Features</div>
            <h2 style={{ fontFamily:"'Montserrat', sans-serif", fontSize:"clamp(26px,3.5vw,40px)", fontWeight:800, margin:0, letterSpacing:-0.5 }}>
              Built to help you <span style={{ color }}>{cfg.cta.toLowerCase()}</span>
            </h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:18 }}>
            {cfg.features.map(({icon,title,desc},i) => (
              <div key={title} className="al-feature al-reveal" style={{ animationDelay:`${i*0.07}s`,
                background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.06)",
                borderRadius:10, padding:"26px 26px 22px", transition:"all 0.25s",
              }}
                onMouseEnter={e=>{e.currentTarget.style.background=`${color}0A`;e.currentTarget.style.borderColor=`${color}33`;}}
                onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,255,255,0.025)";e.currentTarget.style.borderColor="rgba(255,255,255,0.06)";}}
              >
                <div style={{ fontSize:20, color, marginBottom:14, fontFamily:"'Montserrat', sans-serif" }}>{icon}</div>
                <div style={{ fontFamily:"'Montserrat', sans-serif", fontSize:14, fontWeight:700, color:"#fff", marginBottom:8 }}>{title}</div>
                <div style={{ fontSize:13, color:"rgba(255,255,255,0.36)", lineHeight:1.65, fontWeight:300 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{
        padding:"96px 48px",
        background:"rgba(255,255,255,0.015)",
        borderTop:"1px solid rgba(255,255,255,0.04)", borderBottom:"1px solid rgba(255,255,255,0.04)",
      }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div className="al-reveal" style={{ textAlign:"center", marginBottom:60 }}>
            <div style={{ fontSize:10, fontWeight:600, letterSpacing:4, textTransform:"uppercase", color:`${color}99`, marginBottom:14 }}>Process</div>
            <h2 style={{ fontFamily:"'Montserrat', sans-serif", fontSize:"clamp(26px,3.5vw,40px)", fontWeight:800, margin:0, letterSpacing:-0.5 }}>How it works</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:48 }}>
            {cfg.steps.map(({num,title,desc},i) => (
              <div key={num} className="al-reveal" style={{ animationDelay:`${i*0.1}s` }}>
                <div style={{ fontSize:11, fontWeight:800, color:`${color}55`, fontFamily:"'Montserrat', sans-serif", letterSpacing:2, marginBottom:14 }}>{num}</div>
                <div style={{
                  width:44, height:44, borderRadius:"50%",
                  border:`1px solid ${color}33`, background:`${color}10`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:16, fontWeight:700, marginBottom:18,
                  color, fontFamily:"'Montserrat', sans-serif",
                }}>{i+1}</div>
                <div style={{ fontFamily:"'Montserrat', sans-serif", fontSize:15, fontWeight:700, color:"#fff", marginBottom:10 }}>{title}</div>
                <div style={{ fontSize:13, color:"rgba(255,255,255,0.35)", lineHeight:1.65, fontWeight:300 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={{ padding:"96px 48px" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div className="al-reveal" style={{
            background:`linear-gradient(135deg, ${glow}18 0%, ${color}0A 100%)`,
            border:`1px solid ${color}22`, borderRadius:16,
            padding:"72px 64px", textAlign:"center", position:"relative", overflow:"hidden",
          }}>
            <div style={{ position:"absolute", width:400, height:400, borderRadius:"50%", background:`radial-gradient(circle, ${glow}12 0%, transparent 70%)`, top:"-30%", right:"10%", pointerEvents:"none" }} />
            <div style={{ fontSize:10, fontWeight:600, letterSpacing:4, textTransform:"uppercase", color:`${color}99`, marginBottom:16 }}>Get Started Today</div>
            <h2 style={{ fontFamily:"'Montserrat', sans-serif", fontSize:"clamp(24px,3.5vw,38px)", fontWeight:900, margin:"0 0 14px", letterSpacing:-0.5 }}>
              Ready to {cfg.cta.toLowerCase()}?
            </h2>
            <p style={{ fontSize:15, color:"rgba(255,255,255,0.35)", maxWidth:460, margin:"0 auto 38px", lineHeight:1.75, fontWeight:300 }}>
              Join thousands of students already using {name} to study smarter and achieve better results.
            </p>
            <button style={{
              background:color, border:"none", borderRadius:6,
              padding:"15px 40px", cursor:"pointer", color:"rgba(0,0,0,0.85)",
              fontSize:13, fontWeight:700, fontFamily:"'Montserrat', sans-serif",
              letterSpacing:1.5, textTransform:"uppercase", transition:"all 0.2s",
              boxShadow:`0 8px 32px ${glow}44`,
            }}
              onMouseEnter={e=>{e.target.style.transform="translateY(-2px)";e.target.style.boxShadow=`0 12px 40px ${glow}66`;}}
              onMouseLeave={e=>{e.target.style.transform="none";e.target.style.boxShadow=`0 8px 32px ${glow}44`;}}
            >{cfg.cta} →</button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        borderTop:"1px solid rgba(255,255,255,0.05)", padding:"36px 48px",
        display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:14,
      }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:22, height:22, borderRadius:"50%", background:`linear-gradient(135deg, ${glow}, ${color})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontFamily:"'Montserrat', sans-serif", fontWeight:800, color:"rgba(0,0,0,0.75)" }}>{symbol}</div>
          <span style={{ fontFamily:"'Montserrat', sans-serif", fontSize:12, fontWeight:700, color:`${color}99`, letterSpacing:0.5 }}>{name}</span>
          <span style={{ fontSize:10, color:"rgba(255,255,255,0.15)", marginLeft:6 }}>· Part of Ace It</span>
        </div>
        <div style={{ fontSize:10, color:"rgba(255,255,255,0.15)" }}>© 2026 Ace It · All rights reserved</div>
        <div style={{ display:"flex", gap:22 }}>
          {["Privacy","Terms","Support"].map(l => (
            <span key={l} style={{ fontSize:11, color:"rgba(255,255,255,0.22)", cursor:"pointer", transition:"color 0.18s" }}
              onMouseEnter={e=>e.target.style.color="rgba(255,255,255,0.6)"} onMouseLeave={e=>e.target.style.color="rgba(255,255,255,0.22)"}
            >{l}</span>
          ))}
        </div>
      </footer>
    </div>
  );
}


// Landing page app list (old version)
const LANDING_APPS = [
  { icon:"✦", name:"Flash Cards",        color:"#C8B8FF", glow:"#9B7FFF", desc:"Build decks from any text, paste notes for instant AI-generated cards, and study with 9 smart modes including spaced repetition and focus mode." },
  { icon:"⬡", name:"Notes",           color:"#F0D080", glow:"#D4A830", desc:"Write, record, and organize your notes. Upload any material — AI instantly builds comprehensive study notes, flashcards, and summaries." },
  { icon:"✺", name:"Brain Map",          color:"#F0A8C0", glow:"#D4607A", desc:"Build visual mind maps that connect ideas. Attach flashcard decks directly to any node so studying and understanding happen in the same place." },
  { icon:"≋", name:"Text Simplifier",    color:"#6ED9B8", glow:"#2BAE7E", desc:"Paste any complex text or drop a YouTube link. Choose how much detail you want and get a clean, organized version you can actually understand." },
  { icon:"◎", name:"Ace Academy",        color:"#7FD4C8", glow:"#4FBFB0", desc:"A complete AI school from elementary through college. Adaptive lessons, cinematic story-based learning, and personalized paths for every learner." },
  { icon:"◷", name:"Tracker",          color:"#6ED9B8", glow:"#2BAE7E", desc:"Your all-in-one planner, calendar, to-do list, and reminder system. Syncs with your courses and adds due dates directly to your device calendar." },
  { icon:"⟡", name:"Universe",           color:"#D0A8F8", glow:"#A060E8", desc:"Replace scattered web searches with one verified AI knowledge hub. Deep dive any topic, check facts, and watch how all knowledge connects." },
  { icon:"◉", name:"Earth's Record",     color:"#88D8A8", glow:"#40B870", desc:"A tamper-resistant global archive of human history, culture, and knowledge — every perspective, every civilization, preserved forever." },
  { icon:"◇", name:"Career Compass",     color:"#F8E070", glow:"#D4B820", desc:"Map your path from where you are to where you want to be. Discover careers, close skill gaps, and track every certification you're working toward." },
  { icon:"⊕", name:"Personal Assistant", color:"#90C8F8", glow:"#4898E8", desc:"Your AI guide across the entire platform. Answers questions, builds study plans, detects when you're burning out, and connects all your apps." },
  { icon:"⬟", name:"Mental Health",      color:"#FFB3C6", glow:"#FF6B9D", desc:"Study hard without burning out. Daily mood check-ins, guided mindfulness, emotional journaling, and well-being tools built for students." },
  { icon:"⬢", name:"Flow",              color:"#A8E6CF", glow:"#56C596", desc:"Your personal learning optimizer. Detects how you learn best, builds your ideal study environment, and eliminates wasted time." },
  { icon:"❋", name:"Study Buddy",        color:"#FFA8D0", glow:"#FF5CA8", desc:"Never study alone again. Your real-time AI partner quizzes you, explains concepts, tracks your weak spots, and celebrates every win." },
];
