/* Synaptro.AI — interactive AI demos (static simulations, no backend).
   One modal shell (#demo-modal); each demo = { meta, render(), run(ctx) }.
   Mock data lives in DEMO_DATA, presentation in the render/run functions.
   All sequences are cancelable: every open/reset bumps `runToken` and
   in-flight timelines check ctx.alive() before each step.
   Four demos are driven by the visitor rather than played back: sales
   (reply chips), support (chips or free text), analyst (question chips,
   chart tooltips) and forecast (sliders). The modal footer browses demos. */
(function () {
  "use strict";

  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tiny inline icon set (lucide-style strokes) ---------- */
  function svg(inner, cls) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon' + (cls ? " " + cls : "") + '" aria-hidden="true">' + inner + "</svg>";
  }
  var I = {
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    arrow: svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
    alert: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
    calendar: svg('<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
    mail: svg('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
    search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    userPlus: svg('<path d="M2 21a8 8 0 0 1 13.292-6"/><circle cx="10" cy="8" r="5"/><path d="M19 16v6"/><path d="M22 19h-6"/>'),
    filter: svg('<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>'),
    database: svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>'),
    zap: svg('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>'),
    sparkle: svg('<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'),
    file: svg('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>'),
    phone: svg('<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>'),
  };

  /* ---------- mock data ---------- */
  var DEMO_DATA = {
    sales: {
      // The visitor plays the prospect. Each step is one AI question plus the
      // replies on offer; `pts` feeds the live lead score (starting at `base`).
      base: 40,
      qualifyAt: 75,
      steps: [
        {
          key: "usecase", field: "Use case",
          ask: "Hi, I'm the sales assistant. What would you most like to improve?",
          options: [
            { label: "Sales follow-ups", value: "Sales automation", pts: 14 },
            { label: "Customer support", value: "Support automation", pts: 12 },
            { label: "Reporting", value: "Reporting & BI", pts: 9 },
          ],
        },
        {
          key: "size", field: "Team size",
          ask: "Got it. How many people would use it?",
          options: [
            { label: "Fewer than 10", value: "Under 10 people", pts: 6 },
            { label: "10 to 50", value: "10–50 people", pts: 11 },
            { label: "More than 50", value: "50+ people", pts: 15 },
          ],
        },
        {
          key: "crm", field: "Current tools",
          ask: "Which tool holds your customer data today?",
          options: [
            { label: "Salesforce", value: "Salesforce", pts: 10 },
            { label: "HubSpot", value: "HubSpot", pts: 10 },
            { label: "Spreadsheets", value: "Spreadsheets", pts: 6 },
          ],
        },
        {
          key: "budget", field: "Budget",
          ask: "Last one. What budget range are you working with?",
          options: [
            { label: "Under $5k", value: "Under $5k", pts: 5 },
            { label: "$5k to $20k", value: "$5k–$20k", pts: 12 },
            { label: "$20k or more", value: "$20k+", pts: 18 },
          ],
        },
      ],
      close: {
        hot: "Thanks. This looks like a strong fit. I can book you 30 minutes with a specialist this week.",
        warm: "Thanks. I'll send a short guide that matches where you are now, and check back in two weeks.",
      },
      outcome: "<b>Qualified in under a minute.</b>&nbsp;Discovery handled before a rep ever picks up the phone.",
      outcomeWarm: "<b>Sorted in under a minute.</b>&nbsp;Reps only spend time on leads that are ready, and nobody is left without a reply.",
    },
    support: {
      greeting: "Hi Rahul, I'm the support assistant. What can I help with?",
      // Typed questions are matched to a scenario by keyword; anything the AI
      // cannot place goes to the last scenario, a hand-off to a person.
      scenarios: [
        {
          chip: "Where is my order?",
          match: /order|arriv|where|track|late|ship|deliver/i,
          customer: "My order hasn't arrived yet.",
          ai: "I found your order #48291. It is currently out for delivery and expected to arrive today.",
          fields: [
            ["Intent", "Order Status", "acc"],
            ["Customer", "Rahul Sharma", ""],
            ["Order", "#48291", ""],
            ["Resolution", "Automated", "ok"],
          ],
          confidence: 97,
          checks: ["Customer identified", "Order found", "Issue resolved", "CRM updated"],
          outcome: "<b>Resolved in 4.2 seconds</b>&nbsp;— no ticket, no queue, no agent time.",
        },
        {
          chip: "Change my address",
          match: /address|move|moving|wrong house|change/i,
          customer: "Can I change the delivery address on my order?",
          ai: "Of course. I've updated the delivery address on order #48291 to the new address on your profile — you'll receive a confirmation email shortly.",
          fields: [
            ["Intent", "Address Change", "acc"],
            ["Customer", "Rahul Sharma", ""],
            ["Order", "#48291", ""],
            ["Resolution", "Automated", "ok"],
          ],
          confidence: 94,
          checks: ["Customer identified", "Address validated", "Order updated", "Confirmation sent"],
          outcome: "<b>Updated without a ticket.</b>&nbsp;Every routine request handled without your team.",
        },
        {
          chip: "I want a refund",
          match: /refund|return|money back|damaged|broken|cancel/i,
          customer: "I'd like a refund for a damaged item.",
          ai: "I'm sorry about that. I've approved a refund of $64.00 for the damaged item on order #48291. It will reach your card in 3 to 5 business days.",
          fields: [
            ["Intent", "Refund Request", "acc"],
            ["Customer", "Rahul Sharma", ""],
            ["Policy", "Inside 30-day window", "ok"],
            ["Resolution", "Automated", "ok"],
          ],
          confidence: 95,
          checks: ["Customer identified", "Refund policy checked", "Refund issued", "CRM updated"],
          outcome: "<b>Refund handled in 6 seconds</b>&nbsp;— inside your policy, with a full audit trail.",
        },
        {
          customer: "",
          ai: "I want to get this right, so I'm passing you to Priya on our support team. She can already see this conversation, so you won't need to repeat yourself.",
          fields: [
            ["Intent", "Needs a person", "warn"],
            ["Customer", "Rahul Sharma", ""],
            ["Routed to", "Priya · Tier 2", ""],
            ["Resolution", "Handed to a human", "warn"],
          ],
          confidence: 58,
          checks: ["Customer identified", "Conversation summarised", "Right team chosen", "Agent notified"],
          outcome: "<b>Handed over with full context.</b>&nbsp;When the AI isn't sure, it says so and a person takes over.",
        },
      ],
    },
    document: {
      file: { name: "Acme_Contract.pdf", meta: "12 pages · 1.4 MB" },
      fields: [
        ["Contract value", "$240,000", ""],
        ["Renewal date", "Dec 12, 2027", ""],
        ["Payment terms", "Net 30", ""],
        ["Risk level", "Medium", "warn"],
      ],
      summary: "Contract contains a renewal clause with a 90-day notification requirement.",
      risks: [
        { title: "Auto-renewal clause", detail: "Renews automatically unless cancelled in writing 90 days before Dec 12, 2027." },
        { title: "Liability cap below standard", detail: "Cap set at 6 months of fees — below the 12-month market norm." },
        { title: "Unilateral price escalation", detail: "Vendor may raise fees up to 8% annually without renegotiation." },
      ],
      outcome: "<b>47 data points extracted, 3 risks flagged</b>&nbsp;— roughly 4 hours of manual review saved.",
    },
    voice: {
      startSeconds: 161, // 00:02:41
      lines: [
        { who: "ai", text: "Hi Sarah, I'm calling regarding your appointment tomorrow." },
        { who: "cust", text: "Yes." },
        { who: "ai", text: "Would 3 PM work better for you?" },
        { who: "cust", text: "Yes, that works." },
        { who: "ai", text: "Perfect. I've moved your appointment to 3 PM." },
      ],
      results: ["Appointment Rescheduled", "CRM Updated", "Confirmation Sent"],
      summary: "Sarah confirmed the reschedule to 3:00 PM tomorrow. The calendar was updated in real time, the CRM record was amended, and an SMS confirmation was sent — total handling time 2 minutes 58 seconds, no human involvement.",
      outcome: "<b>Call handled end-to-end by AI</b>&nbsp;— zero staff minutes, zero missed follow-ups.",
    },
    analyst: {
      questions: [
        {
          q: "Why did revenue decrease last month?",
          kpiLabel: "Revenue",
          from: "$42.8M", to: "$38.2M", toNum: 38.2, prefix: "$", suffix: "M",
          delta: "-10.7%", deltaUp: false,
          reasons: ["Enterprise sales ↓ 14%", "Churn increased 2.1%", "North region ↓ 18%"],
          rec: "Focus on the North region and investigate the increase in enterprise churn.",
          series: [42.1, 43.6, 42.9, 44.2, 42.8, 38.2],
          drop: true,
          outcome: "<b>Root cause in 9 seconds</b>&nbsp;— not an afternoon of spreadsheet archaeology.",
        },
        {
          q: "Which region performed best last month?",
          kpiLabel: "West region revenue",
          from: "$11.3M", to: "$12.4M", toNum: 12.4, prefix: "$", suffix: "M",
          delta: "+9.3%", deltaUp: true,
          reasons: ["Expansion deals ↑ 22%", "14 new enterprise logos", "Win rate up to 31%"],
          rec: "Replicate the West region's expansion playbook in North and East next quarter.",
          series: [9.8, 10.4, 10.9, 11.1, 11.3, 12.4],
          drop: false,
          outcome: "<b>Follow-up answered instantly</b>&nbsp;— your data team never left their real work.",
        },
        {
          q: "Is customer churn getting worse?",
          kpiLabel: "Monthly churn",
          from: "1.8%", to: "2.6%", toNum: 2.6, prefix: "", suffix: "%",
          delta: "+0.8 pts", deltaUp: false,
          reasons: ["Onboarding drop-off ↑ 19%", "Support wait time doubled", "2 enterprise accounts lost"],
          rec: "Fix onboarding first: accounts that finish setup in week one churn three times less.",
          series: [1.8, 1.9, 1.9, 2.1, 2.3, 2.6],
          drop: true,
          outcome: "<b>Any question, answered in seconds</b>&nbsp;— without opening a spreadsheet.",
        },
      ],
    },
    research: {
      url: "acme.com",
      steps: ["Analyzing website...", "Finding company information...", "Analyzing technology...", "Identifying business signals...", "Generating opportunity..."],
      profile: [
        ["Industry", "SaaS", ""],
        ["Employees", "250", ""],
        ["Revenue", "$35M", ""],
      ],
      stack: ["Salesforce", "HubSpot", "AWS", "React"],
      signals: [
        { icon: "🔥", text: "Hiring 12 engineers", cls: "hot" },
        { icon: "🔥", text: "Recently raised $20M", cls: "hot" },
        { icon: "⚡", text: "Expanding into Europe", cls: "warn" },
      ],
      opportunity: "Acme could benefit from automating customer onboarding.",
      email: {
        to: "VP Operations, Acme Inc.",
        subject: "Automating onboarding as Acme scales into Europe",
        body: "Hi — congrats on the $20M raise. As you add 12 engineers and expand into Europe, onboarding volume is about to spike. We help SaaS teams like yours automate it end-to-end. Worth a 20-minute look?",
      },
      outcome: "<b>Account research an SDR spends 25 minutes on</b>&nbsp;— generated in 9 seconds.",
    },
    workflow: {
      nodes: [
        { icon: "userPlus", title: "New Lead" },
        { icon: "search", title: "AI Research" },
        { icon: "filter", title: "AI Qualification" },
        { icon: "mail", title: "AI Personalized Email" },
        { icon: "database", title: "CRM Update" },
      ],
      execTime: "12.4 sec",
      checks: ["Lead researched", "Lead qualified", "Email generated", "CRM updated"],
      outcome: "<b>What took your team 45 minutes per lead</b>&nbsp;now runs in 12.4 seconds — on every lead, around the clock.",
    },
    recruiting: {
      job: "Senior Backend Engineer",
      applications: 127,
      candidates: [
        { name: "Sarah Johnson", match: 94, years: "8 years experience", skills: "Python · AWS · Kubernetes", reasoning: "Strong match due to backend architecture experience, AWS expertise, and Kubernetes production experience." },
        { name: "Alex Morgan", match: 89, years: "6 years experience", skills: "Node.js · Kubernetes", reasoning: "Solid Node.js background with Kubernetes at production scale; slightly less cloud-architecture depth than the top candidate." },
        { name: "Daniel Smith", match: 81, years: "5 years experience", skills: "Python · GCP", reasoning: "Good Python fundamentals and GCP experience; fewer years operating high-throughput production systems." },
      ],
      outcome: "<b>127 applications screened in seconds</b>&nbsp;— your team interviews only the top three.",
    },
    email: {
      unread: 47,
      mails: [
        { from: "Acme Corp", subject: "Contract question before signature", preview: "Quick question on clause 4.2 before we sign…", tag: "Urgent", cls: "hot" },
        { from: "Globex", subject: "Pricing for 40 seats?", preview: "We're comparing vendors this week…", tag: "Sales lead", cls: "ok" },
        { from: "CloudServe GmbH", subject: "Invoice #8841 attached", preview: "Please find attached our invoice for…", tag: "Finance", cls: "" },
        { from: "Rahul Sharma", subject: "Where is my order?", preview: "I ordered last Tuesday and haven't…", tag: "Auto-replied", cls: "ok" },
        { from: "SaaS Weekly ×31", subject: "Newsletters & notifications", preview: "This week in SaaS: pricing pages…", tag: "Archived", cls: "" },
      ],
      stats: [
        ["Needs your attention", "2", "hot"],
        ["Sales leads routed", "1", "ok"],
        ["Auto-replied", "9", "ok"],
        ["Archived", "31", ""],
      ],
      draft: "Hi — thanks for flagging clause 4.2. The 60-day term you asked about is covered; I've attached the amended contract ready for signature.",
      outcome: "<b>47 emails triaged in 6 seconds</b>&nbsp;— your first hour of the day, back.",
    },
    invoice: {
      file: { name: "Invoice_8841.pdf", meta: "CloudServe GmbH · 2 pages" },
      steps: ["Reading invoice…", "Extracting line items…", "Matching PO & goods receipt…", "Coding to general ledger…"],
      fields: [
        ["Vendor", "CloudServe GmbH", ""],
        ["Invoice #", "INV-8841", ""],
        ["Amount", "$12,450.00", ""],
        ["Due date", "Oct 3 · Net 30", ""],
        ["GL code", "6200 · Cloud services", "acc"],
      ],
      checks: ["PO-4471 matched", "Amounts within tolerance", "Goods receipt confirmed"],
      outcome: "<b>Touchless 3-way match</b>&nbsp;— 12 minutes of AP work per invoice, gone.",
    },
    meeting: {
      chat: [
        { who: "ai", text: "Budget's approved on our side — we want the pilot live in October." },
        { who: "user", text: "Great. We'll scope 25 seats to start and expand from there." },
        { who: "ai", text: "Perfect. Send the security questionnaire to our IT lead, Dev, before kickoff." },
      ],
      summary: "Client approved budget. 25-seat pilot targeted for October; security review required before kickoff.",
      actions: ["Send security questionnaire to Dev (owner: Sam)", "Draft 25-seat pilot order form", "Book October kickoff call"],
      crm: [
        ["Deal stage", "→ Pilot agreed", "ok"],
        ["Amount", "$18,000 / yr", ""],
        ["Close date", "Oct 15", ""],
        ["Next step", "Security review", "acc"],
      ],
      outcome: "<b>Notes, tasks, and CRM updated</b>&nbsp;before your rep is back at their desk.",
    },
    content: {
      brief: "Launch email for our new analytics dashboard — audience: CFOs",
      variants: [
        { label: "Variant A · Confident", head: "See every dollar, live.", body: "Your finance stack finally speaks CFO: real-time analytics across revenue, spend, and runway — in one dashboard your board will actually read." },
        { label: "Variant B · Practical", head: "Close the books before lunch.", body: "Automated reporting and real-time analytics that turn month-end from a fire drill into a formality. Set up in a day, trusted by finance teams." },
      ],
      checks: ["Brand voice matched (professional · direct)", "Keyword coverage: “real-time analytics” ×3", "Reading grade 8 — scannable in 20 seconds"],
      outcome: "<b>Campaign-ready drafts in seconds</b>&nbsp;— your team edits instead of staring at a blank page.",
    },
    fraud: {
      txns: [
        { main: "$89.00 · Grocery · Card 4412", sub: "Mumbai, IN · known device", tag: "Cleared", cls: "ok", flag: false },
        { main: "$132.50 · Fuel · Card 8830", sub: "Pune, IN · known device", tag: "Cleared", cls: "ok", flag: false },
        { main: "$54.20 · Streaming · Card 4412", sub: "Recurring · 14th month", tag: "Cleared", cls: "ok", flag: false },
        { main: "$4,820.00 · Electronics · Card 4412", sub: "Vilnius, LT · new device · 03:12 local", tag: "Flagged", cls: "warn", flag: true },
      ],
      risk: [
        ["Amount anomaly", "4.2× customer average", "red"],
        ["Device", "First seen — unrecognized", "warn"],
        ["Location", "Vilnius, LT ≠ home region", "red"],
        ["Merchant history", "No prior purchases", "warn"],
      ],
      score: 91,
      actions: ["Card frozen", "SMS verification sent to customer", "Case #7731 opened for review"],
      outcome: "<b>Flagged in 300 milliseconds</b>&nbsp;— before the money left the account.",
    },
    forecast: {
      product: { name: "Wireless Headphones — WH-1042", meta: "Electronics · 4 warehouses" },
      // Inputs to DEMOS.forecast._plan(); `today` is the day of September.
      stock: 340,
      baseDemand: 510,
      today: 4,
      unitRevenue: 108.24,
      series: [310, 340, 355, 395, 430, 510],
    },
    reviews: {
      platforms: ["Google 4.4★ · 128", "Trustpilot 4.7★ · 61", "Yelp 4.1★ · 33"],
      rows: [
        { stars: "★★★★★", main: "“Fast and professional — went above and beyond.”", sub: "Priya M. · Google · 2h ago", tag: "Positive", cls: "ok", flag: false },
        { stars: "★★", main: "“Delivery was late and nobody told us.”", sub: "Arjun K. · Google · 1h ago", tag: "Needs reply", cls: "warn", flag: true },
      ],
      draft: "Hi Arjun — you're right, and we're sorry: your order shipped late and we should have told you first. We've refunded the delivery fee and flagged this with our courier. If anything else is off, reply here and I'll handle it personally.",
      checks: ["Sentiment analyzed across 3 platforms", "Priority review flagged", "On-brand response drafted"],
      outcome: "<b>Every review answered within the hour</b>&nbsp;— without anyone refreshing five dashboards.",
    },
    onboarding: {
      hire: { name: "Priya Patel", role: "Product Designer · starts Monday", initials: "PP" },
      steps: ["Creating email, Slack & Figma accounts…", "Ordering laptop & monitor…", "Enrolling in payroll & benefits…", "Scheduling intro meetings with the team…", "Sending welcome pack & first-week plan…"],
      fields: [
        ["Tasks completed", "12 / 12", "ok"],
        ["Accounts provisioned", "5", ""],
        ["Meetings booked", "4", ""],
        ["Day-one readiness", "100%", "ok"],
      ],
      outcome: "<b>Day-one ready without 14 HR emails</b>&nbsp;— every hire, every time.",
    },
    proposal: {
      brief: "E-commerce site · 200 products · Stripe · 6 weeks",
      steps: ["Parsing requirements…", "Scoping features & effort…", "Pricing against 40 similar projects…", "Assembling proposal document…"],
      fields: [
        ["Scope", "E-commerce store · 200 products", ""],
        ["Integrations", "Stripe · shipping API", ""],
        ["Timeline", "6 weeks · 4 milestones", ""],
        ["Investment", "$14,800 fixed price", "acc"],
      ],
      sections: ["Executive summary", "Scope of work", "Milestones & timeline", "Pricing & terms"],
      summary: "A 200-product e-commerce store with Stripe checkout, inventory sync, and order management — delivered in six weeks for a fixed $14,800, with 30 days of post-launch support included.",
      outcome: "<b>Proposal out the same afternoon</b>&nbsp;— while competitors are still “circling back.”",
    },
    churn: {
      scanned: 214,
      accounts: [
        { name: "Northwind Traders", initials: "NT", plan: "$48k ARR · Enterprise", risk: 87, cls: "risk-high", reasoning: "Usage down 41% in 30 days, the executive champion left the company, and two support tickets have been unresolved for 12+ days.", play: "Exec business review + 90-day success plan" },
        { name: "Globex Corp", initials: "GC", plan: "$22k ARR · Growth", risk: 54, cls: "risk-med", reasoning: "Seat utilization is flat and the last QBR was skipped, but NPS is steady at 42 and billing is healthy.", play: "Feature-adoption campaign + QBR reschedule" },
        { name: "Initech", initials: "IN", plan: "$15k ARR · Growth", risk: 12, cls: "risk-low", reasoning: "Healthy usage growth, seats expanding month over month, renewal highly likely.", play: "Upsell conversation at renewal" },
      ],
      outcome: "<b>At-risk revenue surfaced 60 days early</b>&nbsp;— while there's still time to save it.",
    },
  };

  /* ---------- timeline helpers ---------- */
  var runToken = 0;

  function makeCtx(root) {
    var id = ++runToken;
    var timers = [];
    var ctx = {
      root: root,
      alive: function () { return id === runToken; },
      wait: function (ms) {
        return new Promise(function (res) {
          var t = setTimeout(res, RM ? Math.min(ms, 40) : ms);
          timers.push(t);
        });
      },
      qs: function (sel) { return root.querySelector(sel); },
      qsa: function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); },
      stage: setStage,
    };
    ctx.type = function (el, text) {
      // per-character typing for AI replies
      return new Promise(function (res) {
        if (RM) { el.textContent = text; res(); return; }
        var i = 0;
        (function tick() {
          if (!ctx.alive()) return res();
          el.textContent = text.slice(0, ++i);
          if (i < text.length) { timers.push(setTimeout(tick, 14)); } else res();
        })();
      });
    };
    ctx.count = function (el, to, opts) {
      opts = opts || {};
      return new Promise(function (res) {
        if (RM) { el.textContent = (opts.prefix || "") + to + (opts.suffix || ""); res(); return; }
        var dur = opts.dur || 900, start = null, dec = opts.decimals || 0;
        (function frame(ts) {
          if (!ctx.alive()) return res();
          if (start === null) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (opts.prefix || "") + (eased * to).toFixed(dec) + (opts.suffix || "");
          if (p < 1) requestAnimationFrame(frame); else res();
        })(performance.now());
      });
    };
    return ctx;
  }

  /* ---------- modal shell ---------- */
  var overlay = document.getElementById("demo-modal");
  if (!overlay) return;
  var bodyEl = document.getElementById("dm-body");
  var titleEl = document.getElementById("dm-title");
  var catEl = document.getElementById("dm-cat");
  var descEl = document.getElementById("dm-desc");
  var stagesEl = document.getElementById("dm-stages");
  var currentId = null;
  var lastFocus = null;

const buyerScenarios = {
    sales:["Qualify a new enquiry","A lead record and conversation history","A qualification summary for your sales rep","Time to a useful first reply"],
    support:["Resolve an order enquiry","A support ticket and order history","A draft response and a route for exceptions","Resolution time and reopened tickets"],
    document:["Extract a record from a document","A sample document and required field list","Extracted values for comparison with the source","Fields accepted without correction"],
    voice:["Coordinate a scheduling call","A call script and appointment rules","A call summary and booking for confirmation","Confirmed appointments per call"],
    analyst:["Answer a business question","A dataset and agreed KPI definitions","A chart and explanation to verify against the data","Time to a verified answer"],
    research:["Prepare an account brief","A target account and research criteria","A brief for sales to verify before outreach","Research minutes per verified account"],
    workflow:["Route a request to its owner","A trigger, task owner, and approval rules","An assigned task with its action history","Time from intake to owner acceptance"],
    recruiting:["Review candidates against a role brief","Explicit job criteria and candidate materials","Evidence for a recruiter to review before a hiring decision","Reviewer time and incorrect matches"],
    email:["Triage a shared inbox","Incoming messages and escalation rules","A suggested category and owner for each message","Messages routed correctly on first review"],
    invoice:["Check an invoice before posting","An invoice, purchase order, and matching rules","A reconciliation record with exceptions for finance","Minutes per approved invoice"],
    meeting:["Give meeting actions an owner","A consented transcript and participant list","A draft action list for participants to confirm","Actions still missing an owner after review"],
    content:["Move a brief toward editorial approval","A brief, approved sources, and brand guidance","A draft for an editor to approve before publication","Editing time per approved draft"],
    fraud:["Prioritize transactions for investigation","Transaction examples and investigation rules","Flagged records for an investigator to verify","False alarms per reviewed case"],
    forecast:["Compare demand scenarios","Sales history, stock availability, and planning horizon","A forecast to check against purchasing constraints","Forecast error over comparable periods"],
    reviews:["Prepare a customer review response","Sample reviews and your response policy","A reply draft for staff approval","Time to a reviewed reply"],
    onboarding:["Coordinate a starter checklist","A start date, role, dependencies, and task owners","A plan with actions assigned to people","Outstanding tasks on the start date"],
    proposal:["Scope a proposal from a customer brief","Requirements, rate card, and assumptions","A proposal draft for commercial approval","Time from brief to approved proposal"],
    churn:["Prioritize accounts for a check-in","Usage trends, renewal dates, and account history","Suggested follow-ups for an account manager","Timely outreach on verified at-risk accounts"]
  };
  const journey = document.createElement("nav");
  journey.className = "buyer-steps";
  journey.setAttribute("aria-label","Demo walkthrough");
  for (const [key,label] of [["brief","Scenario"],["sample","Try workflow"],["plan","Pilot plan"]]) {
    const button=document.createElement("button");
    button.type="button";
    button.dataset.step=key;
    button.textContent=label;
    button.addEventListener("click",()=>showBuyerStep(key));
    journey.appendChild(button);
  }
  stagesEl.before(journey);
  function showBuyerStep(step) {
    runToken++;
    for (const button of journey.children) {
      if (button.dataset.step===step) button.setAttribute("aria-current","step");
      else button.removeAttribute("aria-current");
    }
    catEl.textContent = DEMOS[currentId].cat + (step === "sample" ? " ? Sample data" : "");
    stagesEl.hidden=step!=="sample";
    document.getElementById("dm-reset").hidden=step!=="sample";
    bodyEl.scrollTop=0;
    if (step==="sample") { startDemo(); return; }
    const [task,input,outcome,metric]=buyerScenarios[currentId];
    const brief=step==="brief";
    bodyEl.innerHTML='<section class="buyer-panel"><p class="buyer-kicker"></p><h3></h3><dl><dt></dt><dd></dd><dt></dt><dd></dd></dl><button type="button" class="buyer-action"></button></section>';
    const panel=bodyEl.firstElementChild;
    panel.querySelector(".buyer-kicker").textContent=brief?"Sample scenario":"Scoping your pilot";
    panel.querySelector("h3").textContent=task;
    const labels=panel.querySelectorAll("dt"),values=panel.querySelectorAll("dd");
    labels[0].textContent=brief?"What goes in":"Bring to the scoping call";
    values[0].textContent=input;
    labels[1].textContent=brief?"What to look for":"Measure during the pilot";
    values[1].textContent=brief?outcome:metric+". Compare manual and assisted work, including time spent on review.";
    const action=panel.querySelector("button");
    action.textContent=brief?"Run the sample workflow":"Request a scoped quote";
    action.addEventListener("click", () => {
      if (!brief) { location.assign(ctaEl.href); return; }
      showBuyerStep("sample");
      journey.querySelector('[data-step="sample"]').focus();
    });
  }
  function setStage(n) {
    Array.prototype.forEach.call(stagesEl.querySelectorAll(".dm-stage"), function (s) {
      var i = +s.getAttribute("data-stage");
      s.classList.toggle("done", i < n);
      s.classList.toggle("active", i === n);
    });
  }

  // Loads a demo into the open modal (also used by previous / next).
  function showDemo(id) {
    var demo = DEMOS[id];
    if (!demo) return;
    currentId = id;
    catEl.textContent = demo.cat;
    titleEl.textContent = demo.title;
    descEl.textContent = demo.desc;
    syncShell();
    showBuyerStep("brief");
  }

  function openDemo(id) {
    if (!DEMOS[id]) return;
    lastFocus = document.activeElement;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("dm-lock");
    showDemo(id);
    var closeBtn = document.getElementById("dm-close");
    if (closeBtn) closeBtn.focus();
  }

  function startDemo() {
    var demo = DEMOS[currentId];
    // Fresh root per run: event listeners and closures from a previous
    // run (or reset) die with the old element instead of leaking.
    bodyEl.innerHTML = "";
    var inner = document.createElement("div");
    inner.innerHTML = demo.render();
    bodyEl.appendChild(inner);
    bodyEl.scrollTop = 0;
    setStage(0);
    var ctx = makeCtx(inner);
    demo.run(ctx);
  }

  function closeDemo() {
    runToken++; // cancel running timelines
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("dm-lock");
    try { history.replaceState(null, "", window.location.pathname); } catch (e) { /* file:// preview */ }
    setTimeout(function () { if (!overlay.classList.contains("open")) bodyEl.innerHTML = ""; }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.getElementById("dm-close").addEventListener("click", closeDemo);
  document.getElementById("dm-reset").addEventListener("click", function () { if (currentId) startDemo(); });
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeDemo(); });
  document.addEventListener("keydown", function (e) {
    if (!overlay.classList.contains("open")) return;
    if (e.key === "Escape") { closeDemo(); return; }
    // ← / → browse demos, unless the visitor is typing or dragging a slider
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") stepDemo(1);
    if (e.key === "ArrowLeft") stepDemo(-1);
  });

  /* ---------- shared render helpers ---------- */
  function kvRows(fields) {
    return fields.map(function (f) {
      var label = f[0] !== undefined ? f[0] : f.label;
      var value = f[1] !== undefined ? f[1] : f.value;
      var cls = (f[2] !== undefined ? f[2] : f.cls) || "";
      var key = f.key ? ' data-key="' + f.key + '"' : "";
      return '<div class="dx-kv"' + key + '><span>' + label + '</span><b class="' + cls + '">' + value + "</b></div>";
    }).join("");
  }
  function checkList(items) {
    return '<ul class="dx-checks">' + items.map(function (t) { return "<li>" + I.check + "<span>" + t + "</span></li>"; }).join("") + "</ul>";
  }
  function outcomeBar(html) {
    return '<div class="dx-outcome" data-outcome>' + I.zap + "<span>" + html + "</span></div>";
  }
  function showKvSequential(ctx, panel, delay) {
    var rows = Array.prototype.slice.call(panel.querySelectorAll(".dx-kv"));
    var p = Promise.resolve();
    rows.forEach(function (row) {
      p = p.then(function () {
        if (!ctx.alive()) return;
        row.classList.add("on");
        return ctx.wait(delay || 260);
      });
    });
    return p;
  }
  function showChecksSequential(ctx, panel, delay) {
    var items = Array.prototype.slice.call(panel.querySelectorAll(".dx-checks li"));
    var p = Promise.resolve();
    items.forEach(function (li) {
      p = p.then(function () {
        if (!ctx.alive()) return;
        li.classList.add("on");
        return ctx.wait(delay || 300);
      });
    });
    return p;
  }
  function showOutcome(ctx) {
    var o = ctx.qs("[data-outcome]");
    if (o) {
      if (!o.classList.contains("on")) {
        document.dispatchEvent(new CustomEvent("demo-completed", { detail: currentId }));
      }
      o.classList.add("on");
      if (!o.querySelector(".buyer-result-next")) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "buyer-result-next";
        button.textContent = "See the pilot plan";
        button.addEventListener("click", () => {
          showBuyerStep("plan");
          journey.querySelector('[data-step="plan"]').focus();
        });
        o.appendChild(button);
        const calculator = document.createElement("a");
        calculator.href = "/tools/automation-savings/";
        calculator.textContent = "Estimate your savings";
        calculator.className = "buyer-result-next";
        o.appendChild(calculator);
      }
    }
    ctx.stage(3);
  }
  function chatTyping() {
    return '<div class="dx-typing"><span></span><span></span><span></span></div>';
  }
  function addMsg(chat, who, label) {
    var div = document.createElement("div");
    div.className = "dx-msg " + who;
    div.innerHTML = '<span class="dx-who">' + label + '</span><span class="dx-text"></span>';
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div.querySelector(".dx-text");
  }
  // Plays a chat script: user lines appear, AI lines get typing dots then typed text.
  function playChat(ctx, chat, script, labels, onLine) {
    var p = Promise.resolve();
    script.forEach(function (line, idx) {
      p = p.then(function () {
        if (!ctx.alive()) return;
        if (line.who === "user" || line.who === "cust") {
          var el = addMsg(chat, "user", labels.user);
          el.textContent = line.text;
          return ctx.wait(700).then(function () { if (onLine) return onLine(line, idx); });
        }
        var t = document.createElement("div");
        t.innerHTML = chatTyping();
        t = t.firstChild;
        chat.appendChild(t);
        chat.scrollTop = chat.scrollHeight;
        return ctx.wait(RM ? 40 : 750).then(function () {
          if (!ctx.alive()) return;
          t.remove();
          var el = addMsg(chat, "ai", labels.ai);
          return ctx.type(el, line.text);
        }).then(function () {
          if (!ctx.alive()) return;
          return ctx.wait(450).then(function () { if (onLine) return onLine(line, idx); });
        });
      });
    });
    return p;
  }

  /* ================================================================
     DEMO DEFINITIONS
     ================================================================ */
  var DEMOS = {};

  /* ---------- conversation helpers (visitor-driven demos) ---------- */
  // AI line: typing dots, then the text typed out.
  function aiSay(ctx, chat, label, text) {
    var t = document.createElement("div");
    t.innerHTML = chatTyping();
    t = t.firstChild;
    chat.appendChild(t);
    chat.scrollTop = chat.scrollHeight;
    return ctx.wait(RM ? 40 : 650).then(function () {
      if (!ctx.alive()) return;
      t.remove();
      return ctx.type(addMsg(chat, "ai", label), text);
    }).then(function () { chat.scrollTop = chat.scrollHeight; });
  }
  function userSay(chat, label, text) {
    addMsg(chat, "user", label).textContent = text; // textContent: visitor text is never parsed as HTML
  }
  // Shows reply chips in `host` and resolves with the option the visitor picks.
  // `host._pick(i)` lets "Answer for me" choose on the visitor's behalf.
  function askChoice(host, options, hint) {
    return new Promise(function (resolve) {
      host.innerHTML = '<span class="dx-reply-hint">' + (hint || "Your reply") + "</span>" +
        options.map(function (o, i) { return '<button type="button" class="dx-reply" data-reply="' + i + '">' + o.label + "</button>"; }).join("");
      host.classList.add("on");
      function pick(i) {
        host.removeEventListener("click", onClick);
        host._pick = null;
        host.classList.remove("on");
        host.innerHTML = "";
        resolve(options[i]);
      }
      function onClick(e) {
        var b = e.target.closest("[data-reply]");
        if (b) pick(+b.getAttribute("data-reply"));
      }
      host.addEventListener("click", onClick);
      host._pick = pick;
    });
  }

  /* ---------- 01 · Sales agent (the visitor plays the prospect) ---------- */
  DEMOS.sales = {
    cat: "Sales Automation · Demo 01",
    title: "AI Sales Agent",
    desc: "Qualify leads, answer questions, and move prospects toward a meeting — automatically.",
    render: function () {
      var d = DEMO_DATA.sales;
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">' + I.sparkle + "Live conversation · you are the prospect</span>" +
        '<div class="dx-chat dx-chat-fixed" data-chat></div>' +
        '<div class="dx-replies" data-replies></div>' +
        '<div class="dx-convo-foot"><button type="button" class="dx-link" data-auto>' + I.zap + "Answer for me</button></div></div>" +
        '<div class="dx-panel"><span class="dx-label">Lead qualification · updates as you answer</span>' +
        kvRows(d.steps.map(function (s) { return { key: s.key, label: s.field, value: "—" }; })) +
        '<div class="dx-score"><span class="dx-score-num" data-score>' + d.base + '/100</span><span class="dx-score-bar"><i data-scorebar style="width:' + d.base + '%"></i></span></div>' +
        '<div class="dx-btn-row" data-result></div>' +
        "</div></div>" + outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.sales;
      var chat = ctx.qs("[data-chat]");
      var replies = ctx.qs("[data-replies]");
      var scoreEl = ctx.qs("[data-score]");
      var bar = ctx.qs("[data-scorebar]");
      var result = ctx.qs("[data-result]");
      var autoBtn = ctx.qs("[data-auto]");
      var labels = { user: "You", ai: "Synaptro Sales AI" };
      var score = d.base;
      var auto = false;
      ctx.qsa(".dx-kv").forEach(function (row) { row.classList.add("wait"); });
      ctx.stage(0);

      function bestIndex(options) {
        var best = 0;
        options.forEach(function (o, i) { if (o.pts > options[best].pts) best = i; });
        return best;
      }
      function autoPick(options) {
        var pick = replies._pick;
        if (!auto || !pick) return;
        ctx.wait(650).then(function () { if (ctx.alive() && replies._pick === pick) pick(bestIndex(options)); });
      }
      var pending = null; // options currently on offer

      function step(i) {
        if (!ctx.alive()) return;
        if (i >= d.steps.length) return finish();
        var s = d.steps[i];
        return aiSay(ctx, chat, labels.ai, s.ask).then(function () {
          if (!ctx.alive()) return;
          var choice = askChoice(replies, s.options);
          pending = s.options;
          autoPick(s.options);
          return choice;
        }).then(function (opt) {
          pending = null;
          if (!opt || !ctx.alive()) return;
          userSay(chat, labels.user, opt.label);
          chat.scrollTop = chat.scrollHeight;
          if (i === 0) ctx.stage(1);
          var row = ctx.qs('[data-key="' + s.key + '"]');
          if (row) { row.querySelector("b").textContent = opt.value; row.classList.add("on"); }
          score += opt.pts;
          bar.style.width = score + "%";
          scoreEl.textContent = score + "/100";
          return ctx.wait(350).then(function () { return step(i + 1); });
        });
      }
      function finish() {
        var hot = score >= d.qualifyAt;
        ctx.stage(2);
        autoBtn.style.display = "none";
        return aiSay(ctx, chat, labels.ai, hot ? d.close.hot : d.close.warm).then(function () {
          if (!ctx.alive()) return;
          result.innerHTML = hot
            ? '<span class="dx-tag ok">' + I.check + 'Qualified lead</span><button class="dx-btn" data-book="meeting">' + I.calendar + "Book Meeting</button>"
            : '<span class="dx-tag warn">Nurture lead</span><button class="dx-btn" data-book="guide">' + I.mail + "Send Case Study</button>";
          ctx.qs("[data-outcome] span").innerHTML = hot ? d.outcome : d.outcomeWarm;
          showOutcome(ctx);
        });
      }
      step(0);

      ctx.root.addEventListener("click", function (e) {
        var book = e.target.closest("[data-book]");
        if (book) {
          book.outerHTML = '<span class="dx-tag ok">' + I.check +
            (book.getAttribute("data-book") === "meeting" ? "Meeting booked · Tue 11:00 AM" : "Case study sent · follow-up in 14 days") + "</span>";
          return;
        }
        if (e.target.closest("[data-auto]")) {
          auto = true;
          autoBtn.disabled = true;
          autoBtn.lastChild.textContent = "Answering for you…";
          if (pending) autoPick(pending);
        }
      });
    },
  };

  /* ---------- 02 · Support agent (pick an issue or type your own) ---------- */
  DEMOS.support = {
    cat: "Customer Experience · Demo 02",
    title: "AI Customer Support",
    desc: "Resolve customer questions instantly with an AI agent connected to your business knowledge.",
    render: function () {
      var d = DEMO_DATA.support;
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">' + I.sparkle + "Support chat · you are the customer</span>" +
        '<div class="dx-chat dx-chat-fixed" data-chat></div>' +
        '<div class="dx-replies" data-issues><span class="dx-reply-hint">Pick an issue</span>' +
        d.scenarios.map(function (s, i) { return s.chip ? '<button type="button" class="dx-reply" data-issue="' + i + '">' + s.chip + "</button>" : ""; }).join("") + "</div>" +
        '<form class="dx-compose" data-compose><input type="text" name="q" maxlength="140" autocomplete="off" placeholder="…or type your own question" aria-label="Type your own support question">' +
        '<button class="dx-btn" type="submit">Send</button></form></div>' +
        '<div class="dx-panel"><span class="dx-label">What the AI understood</span>' +
        '<p class="dx-empty" data-empty>Ask something on the left. The AI\'s reading of it shows up here.</p>' +
        "<div data-fields></div>" +
        '<div class="dx-kv" style="border-bottom:0" data-confrow><span>Confidence</span><b data-conf>—</b></div>' +
        '<div style="margin-top:0.875rem" data-checks></div>' +
        "</div></div>" + outcomeBar("");
    },
    run: function (ctx) {
      var d = DEMO_DATA.support;
      var chat = ctx.qs("[data-chat]");
      var issues = ctx.qs("[data-issues]");
      var compose = ctx.qs("[data-compose]");
      var input = compose.querySelector("input");
      var sendBtn = compose.querySelector("button");
      var fieldsEl = ctx.qs("[data-fields]");
      var checksEl = ctx.qs("[data-checks]");
      var conf = ctx.qs("[data-conf]");
      var confRow = ctx.qs("[data-confrow]");
      var empty = ctx.qs("[data-empty]");
      var outcome = ctx.qs("[data-outcome]");
      var labels = { user: "You", ai: "Support AI" };
      var busy = false;

      function setBusy(b) {
        busy = b;
        input.disabled = b;
        sendBtn.disabled = b;
        issues.classList.toggle("on", !b);
      }
      function scenarioFor(text) {
        for (var i = 0; i < d.scenarios.length; i++) {
          if (d.scenarios[i].match && d.scenarios[i].match.test(text)) return d.scenarios[i];
        }
        return d.scenarios[d.scenarios.length - 1]; // not sure: hand off to a person
      }
      function resolve(text, s) {
        if (busy || !ctx.alive()) return;
        setBusy(true);
        outcome.classList.remove("on");
        empty.style.display = "none";
        fieldsEl.innerHTML = "";
        checksEl.innerHTML = "";
        confRow.classList.remove("on");
        conf.textContent = "—";
        userSay(chat, labels.user, text);
        chat.scrollTop = chat.scrollHeight;
        ctx.stage(1);
        aiSay(ctx, chat, labels.ai, s.ai).then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          fieldsEl.innerHTML = kvRows(s.fields);
          checksEl.innerHTML = checkList(s.checks);
          return showKvSequential(ctx, fieldsEl, 200);
        }).then(function () {
          if (!ctx.alive()) return;
          confRow.classList.add("on");
          conf.className = s.confidence >= 80 ? "ok" : "warn";
          return ctx.count(conf, s.confidence, { suffix: "%", dur: 700 });
        }).then(function () {
          if (!ctx.alive()) return;
          return showChecksSequential(ctx, checksEl, 220);
        }).then(function () {
          if (!ctx.alive()) return;
          outcome.querySelector("span").innerHTML = s.outcome;
          showOutcome(ctx);
          setBusy(false);
        });
      }

      setBusy(true);
      ctx.stage(0);
      aiSay(ctx, chat, labels.ai, d.greeting).then(function () { if (ctx.alive()) setBusy(false); });

      ctx.root.addEventListener("click", function (e) {
        var chip = e.target.closest("[data-issue]");
        if (!chip) return;
        var s = d.scenarios[+chip.getAttribute("data-issue")];
        resolve(s.customer, s);
      });
      compose.addEventListener("submit", function (e) {
        e.preventDefault();
        var text = input.value.trim();
        if (!text || busy) return;
        input.value = "";
        resolve(text, scenarioFor(text));
      });
    },
  };

  /* ---------- 03 · Document intelligence ---------- */
  DEMOS.document = {
    cat: "Document Intelligence · Demo 03",
    title: "AI Document Intelligence",
    desc: "Turn contracts, invoices, reports, and PDFs into structured business intelligence.",
    render: function () {
      var d = DEMO_DATA.document;
      return '<div class="dx-grid">' +
        '<div><div class="dx-dropzone" data-drop><span class="dx-file-ico">PDF</span>' +
        '<div><div class="dx-file-name">' + d.file.name + '</div><div class="dx-file-meta">' + d.file.meta + "</div></div></div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-analyze>' + I.file + "Analyze Document</button></div>" +
        '<div style="margin-top:1rem;display:none" data-progress-wrap><div class="dx-progress"><i data-progress></i></div>' +
        '<p style="margin-top:0.5rem;font-size:0.75rem;color:var(--dk-mut)" data-status>Analyzing 47 data points…</p></div>' +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-summary-panel><span class="dx-label">AI summary</span>' +
        '<div class="dx-quote">&ldquo;' + d.summary + '&rdquo;</div>' +
        '<div class="dx-btn-row"><button class="dx-btn ghost" data-tab="summary">View Summary</button><button class="dx-btn ghost" data-tab="risks">View Risks</button></div></div></div>' +
        '<div class="dx-panel" style="display:none" data-analysis><span class="dx-label">Document analysis</span>' +
        kvRows(d.fields) +
        '<div class="dx-alert" style="display:none" data-alert>' + I.alert + "<span>3 clauses require attention</span></div>" +
        '<div style="display:none;margin-top:0.75rem" data-risks><span class="dx-label">Flagged clauses</span>' +
        d.risks.map(function (r) { return '<div class="dx-risk"><b>' + r.title + "</b><span>" + r.detail + "</span></div>"; }).join("") +
        "</div></div></div>" + outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var analyze = e.target.closest("[data-analyze]");
        var tab = e.target.closest("[data-tab]");
        if (tab) {
          var risks = ctx.qs("[data-risks]");
          var showRisks = tab.getAttribute("data-tab") === "risks";
          if (risks) risks.style.display = showRisks ? "" : "none";
          return;
        }
        if (!analyze || analyze.disabled) return;
        analyze.disabled = true;
        analyze.innerHTML = "Analyzing…";
        var drop = ctx.qs("[data-drop]");
        drop.classList.add("dx-scanline");
        ctx.stage(1);
        var wrap = ctx.qs("[data-progress-wrap]"); wrap.style.display = "";
        var bar = ctx.qs("[data-progress]");
        var status = ctx.qs("[data-status]");
        var msgs = ["Reading document structure…", "Analyzing 47 data points…", "Extracting key terms…", "Scoring clause risk…"];
        var step = 0;
        (function advance() {
          if (!ctx.alive()) return;
          step++;
          bar.style.width = Math.min(step * 25, 100) + "%";
          status.textContent = msgs[Math.min(step - 1, msgs.length - 1)];
          if (step < 4) { setTimeout(advance, RM ? 40 : 620); return; }
          finish();
        })();
        function finish() {
          ctx.wait(400).then(function () {
            if (!ctx.alive()) return;
            drop.classList.remove("dx-scanline");
            wrap.style.display = "none";
            analyze.style.display = "none";
            ctx.stage(2);
            var panel = ctx.qs("[data-analysis]"); panel.style.display = "";
            return showKvSequential(ctx, panel);
          }).then(function () {
            if (!ctx.alive()) return;
            ctx.qs("[data-alert]").style.display = "";
            return ctx.wait(350);
          }).then(function () {
            if (!ctx.alive()) return;
            ctx.qs("[data-summary-panel]").style.display = "";
            showOutcome(ctx);
          });
        }
      });
    },
  };

  /* ---------- 04 · Voice agent ---------- */
  DEMOS.voice = {
    cat: "Voice AI · Demo 04",
    title: "AI Voice Agent",
    desc: "AI agents that handle real conversations, appointments, support calls, and qualification.",
    render: function () {
      var d = DEMO_DATA.voice;
      var bars = "";
      for (var i = 0; i < 36; i++) bars += "<span></span>";
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><div class="dx-call-head"><span class="dx-call-live">AI Agent — Live Call</span><span class="dx-call-timer" data-timer>00:02:41</span></div>' +
        '<div class="dx-wave" data-wave>' + bars + "</div>" +
        '<div class="dx-transcript">' +
        d.lines.map(function (l) {
          return '<div class="dx-line ' + l.who + '"><span class="dx-spk">' + (l.who === "ai" ? "AI" : "Customer") + '</span><span class="dx-line-text"></span></div>';
        }).join("") + "</div></div>" +
        '<div><div class="dx-panel"><span class="dx-label">Call result</span>' + checkList(d.results) +
        '<div class="dx-btn-row"><button class="dx-btn" data-viewsummary style="display:none">' + I.phone + "View Call Summary</button></div></div>" +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-summarypanel><span class="dx-label">Call summary</span>' +
        '<p class="dx-reasoning">' + d.summary + "</p></div></div></div>" + outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.voice;
      var secs = d.startSeconds;
      var timerEl = ctx.qs("[data-timer]");
      var wave = ctx.qs("[data-wave]");
      var waveBars = ctx.qsa("[data-wave] span");
      var speaking = false;
      ctx.stage(0);
      // call timer
      (function tickTimer() {
        if (!ctx.alive()) return;
        secs++;
        var m = String(Math.floor(secs / 60)).padStart(2, "0");
        var s = String(secs % 60).padStart(2, "0");
        timerEl.textContent = "00:" + m + ":" + s;
        setTimeout(tickTimer, 1000);
      })();
      // waveform animation while "speaking"
      (function tickWave() {
        if (!ctx.alive()) return;
        if (!RM) {
          waveBars.forEach(function (b, i) {
            var base = speaking ? 20 + Math.random() * 70 : 12 + Math.random() * 10;
            var shape = 1 - Math.abs(i - waveBars.length / 2) / (waveBars.length / 1.4);
            b.style.height = Math.max(10, base * (0.5 + shape)) + "%";
          });
        }
        setTimeout(tickWave, 160);
      })();
      var lines = ctx.qsa(".dx-line");
      var p = Promise.resolve().then(function () { return ctx.wait(500); });
      d.lines.forEach(function (line, i) {
        p = p.then(function () {
          if (!ctx.alive()) return;
          if (i === 1) ctx.stage(1);
          speaking = true;
          lines[i].classList.add("on");
          return ctx.type(lines[i].querySelector(".dx-line-text"), line.text).then(function () {
            speaking = false;
            return ctx.wait(line.who === "ai" ? 550 : 750);
          });
        });
      });
      p.then(function () {
        if (!ctx.alive()) return;
        speaking = false;
        wave.classList.add("idle");
        ctx.stage(2);
        return showChecksSequential(ctx, ctx.root);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.qs("[data-viewsummary]").style.display = "";
        showOutcome(ctx);
      });
      ctx.root.addEventListener("click", function (e) {
        if (!e.target.closest("[data-viewsummary]")) return;
        ctx.qs("[data-summarypanel]").style.display = "";
        e.target.closest("[data-viewsummary]").style.display = "none";
      });
    },
  };

  /* ---------- 05 · Data analyst (pick a question, hover the chart) ---------- */
  DEMOS.analyst = {
    cat: "Business Intelligence · Demo 05",
    title: "AI Data Analyst",
    desc: "Ask questions about your business data and get instant insights.",
    render: function () {
      var qs = DEMO_DATA.analyst.questions;
      return '<div class="dx-replies dx-suggest on"><span class="dx-reply-hint">Ask a question</span>' +
        qs.map(function (q, i) { return '<button type="button" class="dx-reply" data-q="' + i + '">' + q.q + "</button>"; }).join("") + "</div>" +
        '<div class="dx-query"><span class="dx-query-box">' + I.search + '<span class="dx-query-ph" data-qtext>Pick a question above</span></span>' +
        '<span class="dx-tag" data-state style="display:none"></span></div>' +
        '<div class="dx-grid" style="display:none" data-result>' +
        '<div class="dx-panel"><span class="dx-label" data-kpilabel>Revenue</span>' +
        '<div class="dx-kpi-big"><span class="from" data-from></span><span class="to" data-to>—</span><span class="delta" data-delta></span></div>' +
        '<svg class="dx-chart-svg" viewBox="0 0 320 150" data-chart></svg>' +
        '<p class="dx-chart-hint">Hover a point to read that month.</p></div>' +
        '<div><div class="dx-panel"><span class="dx-label">Top reasons</span><ol class="dx-reasons" data-reasons></ol></div>' +
        '<div class="dx-panel" style="margin-top:1rem"><span class="dx-label">AI recommendation</span><div class="dx-quote" data-rec></div></div></div>' +
        "</div>" + outcomeBar("");
    },
    // Line chart shared with the forecast demo.
    // opts: { fmt(value) -> tooltip text, still: skip the draw-in animation, min/max: fixed y range }
    _buildChart: function (svgEl, series, drop, opts) {
      opts = opts || {};
      var fmt = opts.fmt || function (v) { return String(v); };
      var w = 320, h = 150, padX = 26, padTop = 14, padBot = 24;
      var min = opts.min !== undefined ? opts.min : Math.min.apply(null, series) * 0.94;
      var max = opts.max !== undefined ? opts.max : Math.max.apply(null, series) * 1.04;
      var months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep"];
      function x(i) { return padX + (i * (w - padX - 10)) / (series.length - 1); }
      function y(v) { return padTop + (1 - (v - min) / (max - min)) * (h - padTop - padBot); }
      var pts = series.map(function (v, i) { return [x(i), y(v)]; });
      var line = "M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
      var area = line + " L" + pts[pts.length - 1][0].toFixed(1) + " " + (h - padBot) + " L" + pts[0][0].toFixed(1) + " " + (h - padBot) + " Z";
      var grid = "";
      for (var g = 0; g < 3; g++) {
        var gy = padTop + (g * (h - padTop - padBot)) / 2;
        grid += '<line class="grid-line" x1="' + padX + '" y1="' + gy + '" x2="' + (w - 10) + '" y2="' + gy + '"/>';
      }
      var labels = months.map(function (m, i) { return '<text class="axis-label" x="' + x(i) + '" y="' + (h - 8) + '" text-anchor="middle">' + m + "</text>"; }).join("");
      var dots = pts.map(function (p, i) {
        var isLast = i === pts.length - 1;
        return '<circle class="rev-dot' + (isLast && drop ? " drop" : "") + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (isLast ? 4 : 2.5) + '"/>';
      }).join("");
      var hits = pts.map(function (p, i) { return '<circle class="rev-hit" data-i="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="14"/>'; }).join("");
      svgEl.innerHTML = '<defs><linearGradient id="dxAreaGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="hsl(224 100% 76%)" stop-opacity="0.3"/><stop offset="100%" stop-color="hsl(224 100% 76%)" stop-opacity="0"/></linearGradient></defs>' +
        grid + '<path class="rev-area" d="' + area + '"/><path class="rev-line" d="' + line + '"/>' + dots + labels +
        '<g class="rev-tip" data-tip style="display:none"><rect y="-9" height="16" rx="4"/><text text-anchor="middle" y="2.5"></text></g>' + hits;
      svgEl._pts = pts;
      svgEl._tips = series.map(function (v, i) { return months[i] + " · " + fmt(v); });
      if (!svgEl._tipWired) {
        svgEl._tipWired = true;
        var hide = function () {
          var tip = svgEl.querySelector("[data-tip]");
          if (tip) tip.style.display = "none";
          Array.prototype.forEach.call(svgEl.querySelectorAll(".rev-dot.hot"), function (c) { c.classList.remove("hot"); });
        };
        svgEl.addEventListener("pointerover", function (e) {
          var hit = e.target.closest ? e.target.closest(".rev-hit") : null;
          hide();
          if (!hit) return;
          var i = +hit.getAttribute("data-i");
          var p = svgEl._pts[i], label = svgEl._tips[i];
          var tip = svgEl.querySelector("[data-tip]");
          var tw = label.length * 4.9 + 12;
          var tx = Math.max(tw / 2 + 2, Math.min(318 - tw / 2, p[0]));
          var ty = p[1] < 30 ? p[1] + 20 : p[1] - 15;
          tip.setAttribute("transform", "translate(" + tx.toFixed(1) + " " + ty.toFixed(1) + ")");
          var rect = tip.querySelector("rect");
          rect.setAttribute("x", (-tw / 2).toFixed(1));
          rect.setAttribute("width", tw.toFixed(1));
          tip.querySelector("text").textContent = label;
          tip.style.display = "";
          var dot = svgEl.querySelectorAll(".rev-dot")[i];
          if (dot) dot.classList.add("hot");
        });
        svgEl.addEventListener("pointerleave", hide);
      }
      if (opts.still) { svgEl.classList.add("still"); return; }
      svgEl.classList.remove("still", "play");
      void svgEl.getBoundingClientRect(); // restart CSS animations
      svgEl.classList.add("play");
    },
    run: function (ctx) {
      var self = DEMOS.analyst;
      var questions = DEMO_DATA.analyst.questions;
      var qText = ctx.qs("[data-qtext]");
      var state = ctx.qs("[data-state]");
      var result = ctx.qs("[data-result]");
      var outcome = ctx.qs("[data-outcome]");
      var chips = ctx.qsa("[data-q]");
      var busy = false;
      ctx.stage(0);

      function ask(idx) {
        if (busy || !ctx.alive()) return;
        busy = true;
        var d = questions[idx];
        chips.forEach(function (b, i) { b.classList.toggle("sel", i === idx); b.disabled = true; });
        outcome.classList.remove("on");
        result.style.display = "none";
        state.style.display = "none";
        qText.classList.remove("dx-query-ph");
        qText.textContent = "";
        ctx.stage(0);
        ctx.type(qText, d.q).then(function () {
          if (!ctx.alive()) return;
          ctx.stage(1);
          state.className = "dx-tag";
          state.textContent = "Analyzing…";
          state.style.display = "";
          return ctx.wait(RM ? 40 : 900);
        }).then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          state.className = "dx-tag ok";
          state.textContent = "Answer ready";
          result.style.display = "";
          ctx.qs("[data-kpilabel]").textContent = d.kpiLabel;
          ctx.qs("[data-from]").textContent = d.from;
          var delta = ctx.qs("[data-delta]");
          delta.textContent = d.delta;
          delta.classList.toggle("up", d.deltaUp);
          ctx.qs("[data-reasons]").innerHTML = d.reasons.map(function (r) { return "<li><span>" + r + "</span></li>"; }).join("");
          ctx.qs("[data-rec]").innerHTML = "&ldquo;" + d.rec + "&rdquo;";
          self._buildChart(ctx.qs("[data-chart]"), d.series, d.drop, {
            fmt: function (v) { return d.prefix + v.toFixed(1) + d.suffix; },
          });
          return ctx.count(ctx.qs("[data-to]"), d.toNum, { prefix: d.prefix, suffix: d.suffix, decimals: 1, dur: 1000 });
        }).then(function () {
          if (!ctx.alive()) return;
          var p = Promise.resolve();
          ctx.qsa("[data-reasons] li").forEach(function (li) {
            p = p.then(function () { if (!ctx.alive()) return; li.classList.add("on"); return ctx.wait(240); });
          });
          return p;
        }).then(function () {
          if (!ctx.alive()) return;
          outcome.querySelector("span").innerHTML = d.outcome;
          showOutcome(ctx);
          busy = false;
          chips.forEach(function (b) { b.disabled = false; });
        });
      }

      ctx.root.addEventListener("click", function (e) {
        var chip = e.target.closest("[data-q]");
        if (chip) ask(+chip.getAttribute("data-q"));
      });
    },
  };

  /* ---------- 06 · Lead researcher ---------- */
  DEMOS.research = {
    cat: "Sales Intelligence · Demo 06",
    title: "AI Lead Researcher",
    desc: "Research companies, identify opportunities, and generate actionable sales intelligence.",
    render: function () {
      var d = DEMO_DATA.research;
      return '<div class="dx-query"><span class="dx-query-box">' + I.search + "<span>" + d.url + "</span></span>" +
        '<button class="dx-btn" data-research>Research Company</button></div>' +
        '<div class="dx-panel" style="display:none" data-steps-panel><span class="dx-label">AI research in progress</span>' +
        '<ul class="dx-steps">' + d.steps.map(function (s) { return '<li><span class="dx-step-ico"></span>' + s + "</li>"; }).join("") + "</ul></div>" +
        '<div class="dx-grid" style="display:none;margin-top:1.25rem" data-profile>' +
        '<div><div class="dx-panel"><span class="dx-label">Acme Inc.</span>' + kvRows(d.profile) + "</div>" +
        '<div class="dx-panel" style="margin-top:1rem"><span class="dx-label">Tech stack</span><div class="dx-tag-row">' +
        d.stack.map(function (t) { return '<span class="dx-tag">' + I.check + t + "</span>"; }).join("") + "</div>" +
        '<span class="dx-label" style="margin-top:1rem">Business signals</span><div class="dx-tag-row">' +
        d.signals.map(function (s) { return '<span class="dx-tag ' + s.cls + '">' + s.icon + " " + s.text + "</span>"; }).join("") + "</div></div></div>" +
        '<div><div class="dx-panel"><span class="dx-label">AI opportunity</span><div class="dx-quote">&ldquo;' + d.opportunity + '&rdquo;</div>' +
        '<div class="dx-kv on" style="margin-top:0.5rem"><span>Potential value</span><b class="ok">High</b></div>' +
        '<div class="dx-btn-row"><button class="dx-btn" data-outreach>' + I.mail + "Generate Outreach</button></div></div>" +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-email><span class="dx-label">Draft outreach</span>' +
        '<div class="dx-kv on"><span>To</span><b>' + d.email.to + "</b></div>" +
        '<div class="dx-kv on"><span>Subject</span><b>' + d.email.subject + "</b></div>" +
        '<p class="dx-reasoning" style="margin-top:0.6rem">' + d.email.body + "</p></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var res = e.target.closest("[data-research]");
        if (res && !res.disabled) {
          res.disabled = true; res.textContent = "Researching…";
          ctx.stage(1);
          var panel = ctx.qs("[data-steps-panel]");
          panel.style.display = "";
          var steps = ctx.qsa(".dx-steps li");
          var p = Promise.resolve();
          steps.forEach(function (li) {
            p = p.then(function () {
              if (!ctx.alive()) return;
              li.classList.add("run");
              return ctx.wait(RM ? 40 : 650).then(function () { li.classList.remove("run"); li.classList.add("ok"); });
            });
          });
          p.then(function () {
            if (!ctx.alive()) return;
            return ctx.wait(300);
          }).then(function () {
            if (!ctx.alive()) return;
            panel.style.display = "none";
            res.closest(".dx-query").style.display = "none";
            ctx.stage(2);
            var prof = ctx.qs("[data-profile]");
            prof.style.display = "";
            return showKvSequential(ctx, prof);
          }).then(function () {
            if (!ctx.alive()) return;
            showOutcome(ctx);
          });
          return;
        }
        var out = e.target.closest("[data-outreach]");
        if (out) {
          ctx.qs("[data-email]").style.display = "";
          out.style.display = "none";
        }
      });
    },
  };

  /* ---------- 07 · Workflow automation ---------- */
  DEMOS.workflow = {
    cat: "Process Automation · Demo 07",
    title: "AI Workflow Automation",
    desc: "Connect AI agents to your existing tools and automate repetitive business processes.",
    render: function () {
      var d = DEMO_DATA.workflow;
      var nodes = d.nodes.map(function (n, i) {
        return '<div class="wf-node" data-node="' + i + '"><span class="wf-node-ico">' + I[n.icon] + "</span>" +
          '<span><span class="wf-node-title">' + n.title + '</span><span class="wf-node-state" data-state>Waiting</span></span></div>' +
          (i < d.nodes.length - 1 ? '<span class="wf-link" data-link="' + i + '"></span>' : "");
      }).join("");
      return '<div class="wf-canvas"><div class="wf-track">' + nodes + "</div></div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-run>' + I.zap + 'Run Workflow</button><span class="dx-tag" data-progress-tag style="display:none">0/5 steps</span></div>' +
        '<div class="wf-summary" data-summary><div class="dx-panel"><span class="dx-label">Workflow completed</span>' +
        '<div class="wf-stats"><div class="wf-stat"><b>5/5</b><span>Steps completed</span></div><div class="wf-stat"><b>' + d.execTime + '</b><span>Execution time</span></div><div class="wf-stat"><b>0</b><span>Manual touches</span></div></div>' +
        checkList(d.checks) + "</div></div>" + outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-run]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Running…";
        ctx.stage(1);
        var tag = ctx.qs("[data-progress-tag]");
        tag.style.display = "";
        var nodes = ctx.qsa(".wf-node");
        var links = ctx.qsa(".wf-link");
        var p = Promise.resolve();
        nodes.forEach(function (node, i) {
          p = p.then(function () {
            if (!ctx.alive()) return;
            node.classList.add("run");
            node.querySelector("[data-state]").textContent = "Running…";
            return ctx.wait(RM ? 40 : 850).then(function () {
              if (!ctx.alive()) return;
              node.classList.remove("run");
              node.classList.add("done");
              node.querySelector("[data-state]").textContent = "Completed";
              tag.textContent = (i + 1) + "/5 steps";
              if (i + 1 === 5) tag.classList.add("ok");
              if (links[i]) links[i].classList.add("on");
              return ctx.wait(200);
            });
          });
        });
        p.then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          var summary = ctx.qs("[data-summary]");
          summary.classList.add("on");
          btn.innerHTML = I.check + "Workflow Completed";
          return showChecksSequential(ctx, summary, 240);
        }).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 08 · Recruiting agent ---------- */
  DEMOS.recruiting = {
    cat: "Talent Operations · Demo 08",
    title: "AI Recruiting Agent",
    desc: "Screen candidates, match skills, and surface the strongest applicants automatically.",
    render: function () {
      var d = DEMO_DATA.recruiting;
      return '<div class="dx-job"><div><h3>' + d.job + '</h3><span class="dx-job-meta">' + d.applications + ' applications · posted 6 days ago</span></div><span class="dx-tag">' + I.sparkle + "AI screening</span></div>" +
        '<div data-screening><div class="dx-progress"><i data-progress></i></div>' +
        '<p style="margin-top:0.5rem;font-size:0.75rem;color:var(--dk-mut)" data-status>Screening ' + d.applications + " applications…</p></div>" +
        '<div class="dx-grid" style="display:none;margin-top:1rem" data-results>' +
        '<div><span class="dx-label">Top matches</span><div class="dx-cand-list">' +
        d.candidates.map(function (c, i) {
          var initials = c.name.split(" ").map(function (w) { return w[0]; }).join("");
          return '<button type="button" class="dx-cand" data-cand="' + i + '"><span class="dx-avatar">' + initials + "</span>" +
            '<span class="dx-cand-info"><b>' + c.name + "</b><span>" + c.years + " · " + c.skills + "</span></span>" +
            '<span class="dx-match"><b>' + c.match + "%</b><span>Match</span></span></button>";
        }).join("") + "</div></div>" +
        '<div class="dx-panel"><span class="dx-label">AI reasoning</span><p class="dx-reasoning" data-reasoning>Select a candidate to see why the AI ranked them.</p>' +
        '<div class="dx-btn-row"><button class="dx-btn" data-view>View Candidate ' + I.arrow + "</button></div></div>" +
        "</div>" + outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.recruiting;
      ctx.stage(0);
      var bar = ctx.qs("[data-progress]");
      var status = ctx.qs("[data-status]");
      ctx.wait(300).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(1);
        var pct = 0;
        return new Promise(function (res) {
          (function adv() {
            if (!ctx.alive()) return res();
            pct += RM ? 100 : 12 + Math.random() * 14;
            bar.style.width = Math.min(pct, 100) + "%";
            status.textContent = "Screening " + Math.min(Math.round((pct / 100) * d.applications), d.applications) + " of " + d.applications + " applications…";
            if (pct < 100) setTimeout(adv, 240); else res();
          })();
        });
      }).then(function () {
        if (!ctx.alive()) return;
        return ctx.wait(300);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.qs("[data-screening]").style.display = "none";
        ctx.stage(2);
        ctx.qs("[data-results]").style.display = "";
        var cands = ctx.qsa(".dx-cand");
        var p = Promise.resolve();
        cands.forEach(function (c) {
          p = p.then(function () { if (!ctx.alive()) return; c.classList.add("on"); return ctx.wait(240); });
        });
        return p;
      }).then(function () {
        if (!ctx.alive()) return;
        selectCand(0);
        showOutcome(ctx);
      });
      function selectCand(i) {
        ctx.qsa(".dx-cand").forEach(function (c, j) { c.classList.toggle("sel", i === j); });
        var r = ctx.qs("[data-reasoning]");
        if (r) r.textContent = "“" + d.candidates[i].reasoning + "”";
      }
      ctx.root.addEventListener("click", function (e) {
        var cand = e.target.closest("[data-cand]");
        if (cand) { selectCand(+cand.getAttribute("data-cand")); return; }
        var view = e.target.closest("[data-view]");
        if (view) view.outerHTML = '<span class="dx-tag ok">' + I.check + "Interview invite sent</span>";
      });
    },
  };

  /* ---------- 09 · Email triage ---------- */
  function mailRows(mails) {
    return '<div class="dx-rows">' + mails.map(function (m, i) {
      return '<div class="dx-row on" data-mail="' + i + '"><div class="dx-row-main"><b>' + m.from + " — " + m.subject + "</b><span>" + m.preview + '</span></div><span class="dx-tag" data-mailtag hidden></span></div>';
    }).join("") + "</div>";
  }
  DEMOS.email = {
    cat: "Productivity · Demo 09",
    title: "AI Email Triage",
    desc: "Classify, prioritize, and draft replies for your inbox — before you finish your coffee.",
    render: function () {
      var d = DEMO_DATA.email;
      return '<div class="dx-grid">' +
        '<div><div class="dx-panel"><span class="dx-label">' + I.mail + "Inbox — " + d.unread + ' unread</span>' + mailRows(d.mails) +
        '<div class="dx-btn-row"><button class="dx-btn" data-triage>' + I.sparkle + "Triage Inbox</button></div></div></div>" +
        '<div><div class="dx-panel"><span class="dx-label">AI triage</span>' + kvRows(d.stats) + "</div>" +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-draftpanel><span class="dx-label">Drafted reply — Acme Corp</span>' +
        '<div class="dx-quote">' + d.draft + "</div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-send>' + I.mail + "Approve &amp; Send</button></div></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.email;
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var send = e.target.closest("[data-send]");
        if (send) { send.outerHTML = '<span class="dx-tag ok">' + I.check + "Sent to Acme Corp</span>"; return; }
        var btn = e.target.closest("[data-triage]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Triaging…";
        ctx.stage(1);
        var rows = ctx.qsa("[data-mail]");
        var p = Promise.resolve();
        rows.forEach(function (row, i) {
          p = p.then(function () {
            if (!ctx.alive()) return;
            var tag = row.querySelector("[data-mailtag]");
            tag.hidden = false;
            tag.className = "dx-tag " + (d.mails[i].cls || "");
            tag.textContent = d.mails[i].tag;
            return ctx.wait(420);
          });
        });
        p.then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          btn.innerHTML = I.check + "Inbox Triaged";
          return showKvSequential(ctx, ctx.root);
        }).then(function () {
          if (!ctx.alive()) return;
          ctx.qs("[data-draftpanel]").style.display = "";
          return ctx.wait(300);
        }).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 10 · Invoice processing ---------- */
  DEMOS.invoice = {
    cat: "Finance Ops · Demo 10",
    title: "AI Invoice Processing",
    desc: "Extract, match, and post invoices to your accounting system — touch-free.",
    render: function () {
      var d = DEMO_DATA.invoice;
      return '<div class="dx-grid">' +
        '<div><div class="dx-dropzone" data-drop><span class="dx-file-ico">PDF</span>' +
        '<div><div class="dx-file-name">' + d.file.name + '</div><div class="dx-file-meta">' + d.file.meta + "</div></div></div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-process>' + I.file + "Process Invoice</button></div>" +
        '<div style="margin-top:1rem;display:none" data-progress-wrap><div class="dx-progress"><i data-progress></i></div>' +
        '<p style="margin-top:0.5rem;font-size:0.75rem;color:var(--dk-mut)" data-status></p></div>' +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-match><span class="dx-label">3-way match</span>' + checkList(d.checks) +
        '<div class="dx-btn-row"><button class="dx-btn" data-post style="display:none">' + I.check + "Approve &amp; Post</button></div></div></div>" +
        '<div class="dx-panel" style="display:none" data-extract><span class="dx-label">Extracted data</span>' + kvRows(d.fields) + "</div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.invoice;
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var post = e.target.closest("[data-post]");
        if (post) {
          post.outerHTML = '<span class="dx-tag ok">' + I.check + "Posted to QuickBooks</span>";
          showOutcome(ctx);
          return;
        }
        var btn = e.target.closest("[data-process]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Processing…";
        ctx.qs("[data-drop]").classList.add("dx-scanline");
        ctx.stage(1);
        var wrap = ctx.qs("[data-progress-wrap]"); wrap.style.display = "";
        var bar = ctx.qs("[data-progress]"), status = ctx.qs("[data-status]");
        var step = 0;
        (function advance() {
          if (!ctx.alive()) return;
          step++;
          bar.style.width = step * 25 + "%";
          status.textContent = d.steps[step - 1];
          if (step < 4) { setTimeout(advance, RM ? 40 : 620); return; }
          ctx.wait(350).then(function () {
            if (!ctx.alive()) return;
            ctx.qs("[data-drop]").classList.remove("dx-scanline");
            wrap.style.display = "none";
            btn.style.display = "none";
            ctx.stage(2);
            var panel = ctx.qs("[data-extract]"); panel.style.display = "";
            return showKvSequential(ctx, panel);
          }).then(function () {
            if (!ctx.alive()) return;
            var m = ctx.qs("[data-match]"); m.style.display = "";
            return showChecksSequential(ctx, m);
          }).then(function () {
            if (!ctx.alive()) return;
            ctx.qs("[data-post]").style.display = "";
          });
        })();
      });
    },
  };

  /* ---------- 11 · Meeting assistant ---------- */
  DEMOS.meeting = {
    cat: "Productivity · Demo 11",
    title: "AI Meeting Assistant",
    desc: "Turn every call into a summary, action items, and an updated CRM — automatically.",
    render: function () {
      var d = DEMO_DATA.meeting;
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">' + I.sparkle + 'Sales call — live transcript</span><div class="dx-chat" data-chat></div></div>' +
        '<div><div class="dx-panel"><span class="dx-label">AI summary</span><div class="dx-quote" data-summary style="display:none">' + d.summary + "</div>" +
        '<span class="dx-label" style="margin-top:1rem">Action items</span>' + checkList(d.actions) + "</div>" +
        '<div class="dx-panel" style="margin-top:1rem"><span class="dx-label">CRM update</span>' + kvRows(d.crm) +
        '<div class="dx-btn-row"><button class="dx-btn" data-sync style="display:none">' + I.database + "Sync to CRM</button></div></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.meeting;
      var chat = ctx.qs("[data-chat]");
      ctx.stage(0);
      playChat(ctx, chat, d.chat, { ai: "Maya · Client", user: "Sam · You" })
        .then(function () { if (!ctx.alive()) return; ctx.stage(1); return ctx.wait(500); })
        .then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          ctx.qs("[data-summary]").style.display = "";
          return showChecksSequential(ctx, ctx.root);
        })
        .then(function () { if (!ctx.alive()) return; return showKvSequential(ctx, ctx.root); })
        .then(function () {
          if (!ctx.alive()) return;
          ctx.qs("[data-sync]").style.display = "";
          showOutcome(ctx);
        });
      ctx.root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-sync]");
        if (b) b.outerHTML = '<span class="dx-tag ok">' + I.check + "Synced to HubSpot</span>";
      });
    },
  };

  /* ---------- 12 · Content studio ---------- */
  DEMOS.content = {
    cat: "Marketing · Demo 12",
    title: "AI Content Studio",
    desc: "Generate on-brand campaign copy with built-in SEO and brand-voice checks.",
    render: function () {
      var d = DEMO_DATA.content;
      return '<div class="dx-query"><span class="dx-query-box">' + I.sparkle + "<span>" + d.brief + "</span></span>" +
        '<button class="dx-btn" data-generate>Generate Copy</button></div>' +
        '<div class="dx-variants">' + d.variants.map(function (v, i) {
          return '<div class="dx-variant" data-variant="' + i + '"><span class="dx-var-label">' + v.label + "</span><h4>" + v.head + "</h4><p>" + v.body + '</p><button class="dx-btn ghost" data-use="' + i + '">Use This Variant</button></div>';
        }).join("") + "</div>" +
        '<div class="dx-panel" style="margin-top:1.25rem;display:none" data-checks><span class="dx-label">Quality checks</span>' + checkList(d.checks) + "</div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var use = e.target.closest("[data-use]");
        if (use) {
          var i = use.getAttribute("data-use");
          ctx.qsa("[data-variant]").forEach(function (v) { v.classList.toggle("sel", v.getAttribute("data-variant") === i); });
          use.outerHTML = '<span class="dx-tag ok">' + I.check + "Copied to campaign</span>";
          return;
        }
        var btn = e.target.closest("[data-generate]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Writing…";
        ctx.stage(1);
        ctx.wait(RM ? 40 : 1200).then(function () {
          if (!ctx.alive()) return;
          btn.innerHTML = I.check + "Drafts Ready";
          ctx.stage(2);
          var vars = ctx.qsa("[data-variant]");
          var p = Promise.resolve();
          vars.forEach(function (v) {
            p = p.then(function () { if (!ctx.alive()) return; v.classList.add("on"); return ctx.wait(350); });
          });
          return p;
        }).then(function () {
          if (!ctx.alive()) return;
          var c = ctx.qs("[data-checks]"); c.style.display = "";
          return showChecksSequential(ctx, c);
        }).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 13 · Fraud detection ---------- */
  DEMOS.fraud = {
    cat: "Risk & Finance · Demo 13",
    title: "AI Fraud Detection",
    desc: "Spot anomalous transactions in milliseconds and act before the money moves.",
    render: function () {
      var d = DEMO_DATA.fraud;
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">' + I.zap + 'Live transaction stream</span><div class="dx-rows">' +
        d.txns.map(function (t, i) {
          return '<div class="dx-row' + (t.flag ? " flag" : "") + '" data-txn="' + i + '"><div class="dx-row-main"><b>' + t.main + "</b><span>" + t.sub + '</span></div><span class="dx-tag ' + t.cls + '">' + t.tag + "</span></div>";
        }).join("") + "</div></div>" +
        '<div><div class="dx-panel" style="display:none" data-risk><span class="dx-label">Risk analysis — flagged transaction</span>' + kvRows(d.risk) +
        '<div class="dx-score"><span class="dx-score-num" style="color:var(--dk-red)" data-score>—</span><span class="dx-score-bar"><i data-scorebar style="background:linear-gradient(90deg,hsl(38 92% 60%),hsl(0 70% 62%))"></i></span></div>' +
        '<div class="dx-btn-row"><button class="dx-btn" data-block>' + I.alert + "Block &amp; Verify</button></div>" +
        '<div style="margin-top:0.875rem;display:none" data-actions>' + checkList(d.actions) + "</div></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.fraud;
      ctx.stage(0);
      var rows = ctx.qsa("[data-txn]");
      var p = Promise.resolve().then(function () { return ctx.wait(400); });
      rows.forEach(function (row, i) {
        p = p.then(function () {
          if (!ctx.alive()) return;
          row.classList.add("on");
          return ctx.wait(d.txns[i].flag ? 500 : 650);
        });
      });
      p.then(function () {
        if (!ctx.alive()) return;
        ctx.stage(1);
        return ctx.wait(500);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(2);
        var panel = ctx.qs("[data-risk]");
        panel.style.display = "";
        return showKvSequential(ctx, panel);
      }).then(function () {
        if (!ctx.alive()) return;
        var bar = ctx.qs("[data-scorebar]");
        if (bar) bar.style.width = d.score + "%";
        return ctx.count(ctx.qs("[data-score]"), d.score, { suffix: "/100", dur: 900 });
      });
      ctx.root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-block]");
        if (!b) return;
        b.outerHTML = '<span class="dx-tag ok">' + I.check + "Blocked &amp; customer verified</span>";
        var acts = ctx.qs("[data-actions]");
        acts.style.display = "";
        showChecksSequential(ctx, acts).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 14 · Demand forecasting (drag the sliders) ---------- */
  DEMOS.forecast = {
    cat: "Supply Chain · Demo 14",
    title: "AI Demand Forecasting",
    desc: "Predict demand, prevent stock-outs, and generate purchase orders before it's urgent.",
    // All numbers on screen come from this one calculation, so the sliders,
    // chart, inventory rows and purchase order always agree.
    _plan: function (uplift, lead) {
      var d = DEMO_DATA.forecast;
      var demand = Math.round(d.baseDemand * (1 + uplift / 100));
      var outDay = d.today + Math.round(d.stock / (demand / 30)); // day of September
      var orderDay = outDay - lead;
      function day(n) { return n <= 0 ? "Aug " + (31 + n) : n <= 30 ? "Sep " + n : "Oct " + (n - 30); }
      return {
        demand: demand,
        stockOut: day(outDay),
        orderBy: day(orderDay),
        late: orderDay <= d.today,
        qty: Math.ceil((demand * 1.45 - d.stock) / 10) * 10,
        confidence: Math.round(92 - uplift * 0.2),
        revenue: Math.round(((demand - d.stock) * d.unitRevenue) / 100) * 100,
        series: d.series.map(function (v, i) { return Math.round(v * (1 + (uplift / 100) * Math.pow(i / (d.series.length - 1), 2))); }),
      };
    },
    render: function () {
      var d = DEMO_DATA.forecast;
      return '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">' + I.search + "Demand forecast</span>" +
        '<div class="dx-row on" style="margin-bottom:0.75rem"><div class="dx-row-main"><b>' + d.product.name + "</b><span>" + d.product.meta + '</span></div><span class="dx-tag" data-fc-state>Forecasting…</span></div>' +
        '<svg class="dx-chart-svg" viewBox="0 0 320 150" data-chart></svg>' +
        '<div class="dx-controls" data-controls style="display:none">' +
        '<label class="dx-range"><span>Planned promotion uplift <b data-uplift-out>0%</b></span><input type="range" min="0" max="40" step="5" value="0" data-uplift></label>' +
        '<label class="dx-range"><span>Supplier lead time <b data-lead-out>12 days</b></span><input type="range" min="5" max="21" step="1" value="12" data-lead></label>' +
        '<p class="dx-chart-hint">Drag the sliders. The forecast and the order update as you go.</p></div></div>' +
        '<div><div class="dx-panel"><span class="dx-label">Inventory position</span>' +
        kvRows([
          { key: "stock", label: "Current stock", value: d.stock + " units" },
          { key: "demand", label: "30-day forecast demand", value: "—", cls: "acc" },
          { key: "stockout", label: "Projected stock-out", value: "—", cls: "warn" },
          { key: "orderby", label: "Order by", value: "—" },
          { key: "conf", label: "Forecast confidence", value: "—", cls: "ok" },
        ]) + "</div>" +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-recpanel><span class="dx-label">AI recommendation</span>' +
        '<div class="dx-quote" data-rec></div>' +
        '<div class="dx-btn-row" data-po-row></div></div></div></div>' +
        outcomeBar("");
    },
    run: function (ctx) {
      var self = DEMOS.forecast;
      var upliftEl = ctx.qs("[data-uplift]");
      var leadEl = ctx.qs("[data-lead]");
      var chart = ctx.qs("[data-chart]");
      var ordered = false;

      function setRow(key, value, cls) {
        var b = ctx.qs('[data-key="' + key + '"] b');
        b.textContent = value;
        if (cls !== undefined) b.className = cls;
      }
      function paint(still) {
        var uplift = +upliftEl.value, lead = +leadEl.value;
        var p = self._plan(uplift, lead);
        ctx.qs("[data-uplift-out]").textContent = (uplift ? "+" : "") + uplift + "%";
        ctx.qs("[data-lead-out]").textContent = lead + " days";
        setRow("demand", p.demand + " units");
        setRow("stockout", p.stockOut, p.late ? "red" : "warn");
        setRow("orderby", p.late ? "Today (expedite)" : p.orderBy, p.late ? "red" : "");
        setRow("conf", p.confidence + "%");
        ctx.qs("[data-rec]").innerHTML = "&ldquo;" + (p.late
          ? "Order " + p.qty + " units today and ask the supplier to expedite. At this lead time the shelf runs empty before new stock lands."
          : "Reorder " + p.qty + " units by " + p.orderBy + " to hold a 98% service level through the seasonal ramp.") + "&rdquo;";
        if (!ordered) {
          ctx.qs("[data-po-row]").innerHTML = '<button class="dx-btn" data-po="' + p.qty + '">' + I.check + "Create Purchase Order · " + p.qty + " units</button>";
        }
        ctx.qs("[data-outcome] span").innerHTML = "<b>Stock-out prevented</b>&nbsp;— roughly $" + p.revenue.toLocaleString("en-US") + " of revenue protected this month.";
        DEMOS.analyst._buildChart(chart, p.series, false, {
          still: still, min: 280, max: 760,
          fmt: function (v) { return v + " units"; },
        });
      }

      ctx.stage(0);
      ctx.wait(600).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(1);
        return ctx.wait(RM ? 40 : 1100);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(2);
        var state = ctx.qs("[data-fc-state]");
        state.className = "dx-tag ok";
        state.textContent = "Forecast ready";
        paint(false);
        return showKvSequential(ctx, ctx.root);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.qs("[data-recpanel]").style.display = "";
        ctx.qs("[data-controls]").style.display = "";
        return ctx.wait(300);
      }).then(function () {
        if (!ctx.alive()) return;
        showOutcome(ctx);
      });

      ctx.root.addEventListener("input", function (e) {
        if (e.target !== upliftEl && e.target !== leadEl) return;
        ordered = false; // changing the plan re-opens the order
        paint(true);
      });
      ctx.root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-po]");
        if (!b) return;
        ordered = true;
        b.outerHTML = '<span class="dx-tag ok">' + I.check + "PO-2210 drafted · " + b.getAttribute("data-po") + " units</span>";
      });
    },
  };

  /* ---------- 15 · Review manager ---------- */
  DEMOS.reviews = {
    cat: "Reputation · Demo 15",
    title: "AI Review Manager",
    desc: "Monitor reviews everywhere, analyze sentiment, and draft on-brand responses.",
    render: function () {
      var d = DEMO_DATA.reviews;
      return '<div class="dx-tag-row" style="margin-bottom:1rem">' + d.platforms.map(function (pl) { return '<span class="dx-tag">' + pl + "</span>"; }).join("") + "</div>" +
        '<div class="dx-grid">' +
        '<div class="dx-panel"><span class="dx-label">Incoming reviews</span><div class="dx-rows">' +
        d.rows.map(function (r, i) {
          return '<div class="dx-row' + (r.flag ? " flag" : "") + '" data-review="' + i + '"><span class="dx-stars">' + r.stars + '</span><div class="dx-row-main"><b>' + r.main + "</b><span>" + r.sub + '</span></div><span class="dx-tag ' + r.cls + '" data-rtag hidden>' + r.tag + "</span></div>";
        }).join("") + "</div>" +
        '<div style="margin-top:0.875rem" data-checks>' + checkList(d.checks) + "</div></div>" +
        '<div class="dx-panel" style="display:none" data-draftpanel><span class="dx-label">AI drafted response — Arjun K.</span>' +
        '<div class="dx-quote">' + d.draft + "</div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-approve>' + I.check + "Approve Response</button></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      var rows = ctx.qsa("[data-review]");
      var p = Promise.resolve().then(function () { return ctx.wait(400); });
      rows.forEach(function (row) {
        p = p.then(function () {
          if (!ctx.alive()) return;
          row.classList.add("on");
          return ctx.wait(550);
        });
      });
      p.then(function () {
        if (!ctx.alive()) return;
        ctx.stage(1);
        return ctx.wait(600);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(2);
        ctx.qsa("[data-rtag]").forEach(function (t) { t.hidden = false; });
        return showChecksSequential(ctx, ctx.qs("[data-checks]"));
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.qs("[data-draftpanel]").style.display = "";
        showOutcome(ctx);
      });
      ctx.root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-approve]");
        if (b) b.outerHTML = '<span class="dx-tag ok">' + I.check + "Posted to Google</span>";
      });
    },
  };

  /* ---------- 16 · Onboarding agent ---------- */
  DEMOS.onboarding = {
    cat: "People Ops · Demo 16",
    title: "AI Onboarding Agent",
    desc: "Provision accounts, schedule intros, and make every new hire day-one ready.",
    render: function () {
      var d = DEMO_DATA.onboarding;
      return '<div class="dx-grid">' +
        '<div><div class="dx-row on" style="margin-bottom:1rem"><span class="dx-avatar">' + d.hire.initials + '</span><div class="dx-row-main"><b>' + d.hire.name + "</b><span>" + d.hire.role + '</span></div><span class="dx-tag" data-ob-state>New hire</span></div>' +
        '<div class="dx-btn-row" style="margin-top:0"><button class="dx-btn" data-runob>' + I.userPlus + "Run Onboarding</button></div>" +
        '<div class="dx-panel" style="margin-top:1rem;display:none" data-steps-panel><span class="dx-label">Onboarding tasks</span>' +
        '<ul class="dx-steps">' + d.steps.map(function (s) { return '<li><span class="dx-step-ico"></span>' + s + "</li>"; }).join("") + "</ul></div></div>" +
        '<div class="dx-panel"><span class="dx-label">Readiness</span>' + kvRows(d.fields) + "</div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-runob]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Running…";
        ctx.stage(1);
        var panel = ctx.qs("[data-steps-panel]");
        panel.style.display = "";
        var steps = ctx.qsa(".dx-steps li");
        var p = Promise.resolve();
        steps.forEach(function (li) {
          p = p.then(function () {
            if (!ctx.alive()) return;
            li.classList.add("run");
            return ctx.wait(RM ? 40 : 700).then(function () { li.classList.remove("run"); li.classList.add("ok"); });
          });
        });
        p.then(function () {
          if (!ctx.alive()) return;
          ctx.stage(2);
          btn.innerHTML = I.check + "Onboarding Complete";
          var state = ctx.qs("[data-ob-state]");
          state.className = "dx-tag ok";
          state.textContent = "Day-one ready";
          return showKvSequential(ctx, ctx.root);
        }).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 17 · Proposal generator ---------- */
  DEMOS.proposal = {
    cat: "Sales Ops · Demo 17",
    title: "AI Proposal Generator",
    desc: "Turn rough requirements into a scoped, priced, client-ready proposal in minutes.",
    render: function () {
      var d = DEMO_DATA.proposal;
      return '<div class="dx-query"><span class="dx-query-box">' + I.file + "<span>" + d.brief + "</span></span>" +
        '<button class="dx-btn" data-generate>Generate Proposal</button></div>' +
        '<div class="dx-panel" style="display:none" data-steps-panel><span class="dx-label">Building proposal</span>' +
        '<ul class="dx-steps">' + d.steps.map(function (s) { return '<li><span class="dx-step-ico"></span>' + s + "</li>"; }).join("") + "</ul></div>" +
        '<div class="dx-grid" style="display:none;margin-top:1.25rem" data-doc>' +
        '<div><div class="dx-panel"><span class="dx-label">Proposal — Acme Retail Pvt Ltd</span>' + kvRows(d.fields) + "</div>" +
        '<div class="dx-panel" style="margin-top:1rem"><span class="dx-label">Document sections</span>' + checkList(d.sections) + "</div></div>" +
        '<div class="dx-panel"><span class="dx-label">Executive summary</span><div class="dx-quote">' + d.summary + "</div>" +
        '<div class="dx-btn-row"><button class="dx-btn" data-sendprop>' + I.mail + "Send to Client</button></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      ctx.stage(0);
      ctx.root.addEventListener("click", function (e) {
        var send = e.target.closest("[data-sendprop]");
        if (send) { send.outerHTML = '<span class="dx-tag ok">' + I.check + "Sent · awaiting signature</span>"; return; }
        var btn = e.target.closest("[data-generate]");
        if (!btn || btn.disabled) return;
        btn.disabled = true; btn.innerHTML = "Generating…";
        ctx.stage(1);
        var panel = ctx.qs("[data-steps-panel]");
        panel.style.display = "";
        var steps = ctx.qsa(".dx-steps li");
        var p = Promise.resolve();
        steps.forEach(function (li) {
          p = p.then(function () {
            if (!ctx.alive()) return;
            li.classList.add("run");
            return ctx.wait(RM ? 40 : 620).then(function () { li.classList.remove("run"); li.classList.add("ok"); });
          });
        });
        p.then(function () {
          if (!ctx.alive()) return;
          panel.style.display = "none";
          btn.closest(".dx-query").style.display = "none";
          ctx.stage(2);
          var doc = ctx.qs("[data-doc]");
          doc.style.display = "";
          return showKvSequential(ctx, doc);
        }).then(function () {
          if (!ctx.alive()) return;
          return showChecksSequential(ctx, ctx.root, 220);
        }).then(function () {
          if (!ctx.alive()) return;
          showOutcome(ctx);
        });
      });
    },
  };

  /* ---------- 18 · Churn predictor ---------- */
  DEMOS.churn = {
    cat: "Customer Success · Demo 18",
    title: "AI Churn Predictor",
    desc: "Surface at-risk accounts weeks early — with the reasons and the save play.",
    render: function () {
      var d = DEMO_DATA.churn;
      return '<div data-scan><div class="dx-progress"><i data-progress></i></div>' +
        '<p style="margin-top:0.5rem;font-size:0.75rem;color:var(--dk-mut)" data-status>Scoring ' + d.scanned + " accounts…</p></div>" +
        '<div class="dx-grid" style="display:none;margin-top:1rem" data-results>' +
        '<div><span class="dx-label">Accounts by churn risk</span><div class="dx-cand-list">' +
        d.accounts.map(function (a, i) {
          return '<button type="button" class="dx-cand" data-acct="' + i + '"><span class="dx-avatar">' + a.initials + "</span>" +
            '<span class="dx-cand-info"><b>' + a.name + "</b><span>" + a.plan + "</span></span>" +
            '<span class="dx-match"><b class="' + a.cls + '" style="color:var(--dk-' + (a.cls === "risk-high" ? "red" : a.cls === "risk-med" ? "warn" : "ok") + ')">' + a.risk + "%</b><span>Churn risk</span></span></button>";
        }).join("") + "</div></div>" +
        '<div><div class="dx-panel"><span class="dx-label">Why this account is at risk</span><p class="dx-reasoning" data-reasoning></p></div>' +
        '<div class="dx-panel" style="margin-top:1rem"><span class="dx-label">Recommended save play</span><div class="dx-quote" data-play></div>' +
        '<div class="dx-btn-row"><button class="dx-btn" data-launch>' + I.zap + "Launch Save Play</button></div></div></div></div>" +
        outcomeBar(d.outcome);
    },
    run: function (ctx) {
      var d = DEMO_DATA.churn;
      ctx.stage(0);
      var bar = ctx.qs("[data-progress]"), status = ctx.qs("[data-status]");
      ctx.wait(300).then(function () {
        if (!ctx.alive()) return;
        ctx.stage(1);
        var pct = 0;
        return new Promise(function (res) {
          (function adv() {
            if (!ctx.alive()) return res();
            pct += RM ? 100 : 14 + Math.random() * 14;
            bar.style.width = Math.min(pct, 100) + "%";
            status.textContent = "Scoring " + Math.min(Math.round((pct / 100) * d.scanned), d.scanned) + " of " + d.scanned + " accounts…";
            if (pct < 100) setTimeout(adv, 230); else res();
          })();
        });
      }).then(function () {
        if (!ctx.alive()) return;
        return ctx.wait(300);
      }).then(function () {
        if (!ctx.alive()) return;
        ctx.qs("[data-scan]").style.display = "none";
        ctx.stage(2);
        ctx.qs("[data-results]").style.display = "";
        var accts = ctx.qsa(".dx-cand");
        var p = Promise.resolve();
        accts.forEach(function (a) {
          p = p.then(function () { if (!ctx.alive()) return; a.classList.add("on"); return ctx.wait(240); });
        });
        return p;
      }).then(function () {
        if (!ctx.alive()) return;
        selectAcct(0);
        showOutcome(ctx);
      });
      function selectAcct(i) {
        ctx.qsa(".dx-cand").forEach(function (a, j) { a.classList.toggle("sel", i === j); });
        ctx.qs("[data-reasoning]").textContent = d.accounts[i].reasoning;
        ctx.qs("[data-play]").textContent = d.accounts[i].play;
      }
      ctx.root.addEventListener("click", function (e) {
        var acct = e.target.closest("[data-acct]");
        if (acct) { selectAcct(+acct.getAttribute("data-acct")); return; }
        var launch = e.target.closest("[data-launch]");
        if (launch) launch.outerHTML = '<span class="dx-tag ok">' + I.check + "Save play launched · CSM assigned</span>";
      });
    },
  };

  /* ---------- modal footer: browse demos, or ask for this one ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll(".demo-card"));
  var order = cards.map(function (c) { return c.getAttribute("data-demo"); }).filter(function (id) { return !!DEMOS[id]; });
  var foot = document.createElement("footer");
  foot.className = "dm-foot";
  foot.innerHTML =
    '<div class="dm-nav"><button type="button" class="dm-btn-ghost" data-dm-step="-1" aria-label="Previous demo">' + I.arrow + "</button>" +
    '<span class="dm-count" data-dm-count></span>' +
    '<button type="button" class="dm-btn-ghost" data-dm-step="1" aria-label="Next demo">' + I.arrow + "</button>" +
    '<span class="dm-keys" aria-hidden="true">or use ← → keys</span></div>' +
    '<a class="dm-cta" data-dm-cta href="/contact/">Discuss this workflow' + I.arrow + "</a>";
  overlay.querySelector(".dm-modal").appendChild(foot);
  var countEl = foot.querySelector("[data-dm-count]");
  var ctaEl = foot.querySelector("[data-dm-cta]");

  function syncShell() {
    countEl.textContent = order.indexOf(currentId) + 1 + " / " + order.length;
    ctaEl.href = "/contact/?" + new URLSearchParams({interest: DEMOS[currentId].title, goal: buyerScenarios[currentId][3]});
    // Keep the address shareable: /ai-demos/?demo=<id> reopens this demo.
    try { history.replaceState(null, "", currentId && overlay.classList.contains("open") ? "?demo=" + currentId : window.location.pathname); } catch (e) { /* file:// preview */ }
  }
  function stepDemo(dir) {
    if (!currentId || !order.length) return;
    var i = order.indexOf(currentId);
    showDemo(order[(i + dir + order.length) % order.length]);
  }
  foot.addEventListener("click", function (e) {
    var b = e.target.closest("[data-dm-step]");
    if (b) stepDemo(+b.getAttribute("data-dm-step"));
  });

  /* ---------- cards: open, spotlight follows the pointer ---------- */
  var HANDS_ON = { sales: 1, support: 1, analyst: 1, forecast: 1 };
  var requestedDemo = new URLSearchParams(window.location.search).get("demo");
  cards.forEach(function (card) {
    var id = card.getAttribute("data-demo");
    if (HANDS_ON[id]) {
      var top = card.querySelector(".demo-card-top");
      if (top) top.insertAdjacentHTML("beforeend", '<span class="demo-badge">You drive it</span>');
    }
    card.addEventListener("click", function () { openDemo(id); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDemo(id); }
    });
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
    if (requestedDemo === id) {
      card.focus({ preventScroll: true });
      openDemo(id);
    }
  });

  /* ---------- library tools: search + category filters + surprise me ---------- */
  var search = document.getElementById("demo-search");
  var count = document.getElementById("demo-count");
  var tools = document.querySelector(".library-tools");
  if (!search || !tools) return;
  var GROUPS = [
    { id: "all", label: "All" },
    { id: "sales", label: "Sales", demos: ["sales", "research", "proposal"] },
    { id: "customers", label: "Customers", demos: ["support", "voice", "reviews", "churn"] },
    { id: "finance", label: "Finance & risk", demos: ["invoice", "fraud", "forecast"] },
    { id: "operations", label: "Operations", demos: ["workflow", "document", "email", "meeting", "onboarding", "recruiting"] },
    { id: "insight", label: "Marketing & data", demos: ["content", "analyst"] },
  ];
  var activeGroup = GROUPS[0];
  var filters = document.createElement("div");
  filters.className = "demo-filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter demos by team");
  filters.innerHTML = GROUPS.map(function (g) {
    var n = g.demos ? g.demos.filter(function (id) { return order.indexOf(id) > -1; }).length : order.length;
    return '<button type="button" class="demo-filter" data-group="' + g.id + '" aria-pressed="' + (g === activeGroup) + '">' + g.label + "<span>" + n + "</span></button>";
  }).join("") + '<button type="button" class="demo-surprise" data-surprise>' + I.sparkle + "Surprise me</button>";
  tools.insertAdjacentElement("afterend", filters);

  function filterDemos() {
    var terms = search.value.trim().toLowerCase().split(/\s+/);
    var shown = 0;
    cards.forEach(function (card) {
      var inGroup = !activeGroup.demos || activeGroup.demos.indexOf(card.getAttribute("data-demo")) > -1;
      var text = card.textContent.toLowerCase();
      var match = inGroup && terms.every(function (term) { return text.indexOf(term) > -1; });
      card.hidden = !match;
      if (match) shown++;
    });
    count.textContent = shown ? shown + (shown === 1 ? " workflow" : " workflows") : "No matching workflows. Try another search.";
  }
  filters.addEventListener("click", function (e) {
    if (e.target.closest("[data-surprise]")) {
      var visible = cards.filter(function (c) { return !c.hidden; });
      var pool = (visible.length ? visible : cards).map(function (c) { return c.getAttribute("data-demo"); });
      openDemo(pool[Math.floor(Math.random() * pool.length)]);
      return;
    }
    var btn = e.target.closest("[data-group]");
    if (!btn) return;
    activeGroup = GROUPS.filter(function (g) { return g.id === btn.getAttribute("data-group"); })[0];
    Array.prototype.forEach.call(filters.querySelectorAll("[data-group]"), function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
    filterDemos();
  });
  search.addEventListener("input", filterDemos);
  filterDemos();
})();
