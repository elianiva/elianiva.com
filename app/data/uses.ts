export type UsesItem = {
  name: string;
  spec: string;
  note: string;
  href?: string;
  /**
   * The reasoning: why this over the alternatives. Optional on purpose, so the
   * page can be half-answered without looking broken.
   */
  why?: string;
  /** What this replaced, and why the old thing lost. */
  swapFor?: string;
};

export type UsesSection = {
  slug: string;
  title: string;
  kicker: string;
  items: UsesItem[];
};

export const usesUpdatedAt = "2026-10-02";

export const uses: UsesSection[] = [
  {
    slug: "hardware",
    title: "hardware",
    kicker: "Hardened sand (silicon) that works hard for me lol",
    items: [
      {
        name: "MacBook Air",
        spec: "M1 · 16GB · 512GB",
        note: "Bought used. I use it every day.",
        why: "You get a lot of machine for the price these days. It doesn't sit at the top of the line, but most of my coding happens outside my local machine, so I don't need a beefy one. I only care about two things: does it feel good for general computing, and does the battery last.",
      },
      {
        name: "ThinkPad X220",
        spec: "i5 · 8GB · 500GB",
        note: "I used this as my main machine. Now Dad uses it most of the time.",
        why: "I did my first serious work on this machine. I still keep it around at my house, and my dad mostly uses it. It did its job back then. If you have a limited budget, I'd recommend getting an old ThinkPad.",
      },
      {
        name: "Mao Wang GK65",
        spec: "Epomaker Wisteria",
        note: "I type on it every day and love it.",
        why: "You get a good 65% keyboard for very little money. It has a full aluminium body with an acrylic backplate, so you can attach an image at the back. I'd probably rank it among the best keyboards I've ever had. I really like how it feels when typing. I bought it cheap from the second-hand market in China.",
      },
      {
        name: "NYK Nemesis MQ-10",
        spec: "PAW 3212",
        note: "It costs little and fulfils my needs.",
        why: "It does its job like any bog-standard wireless mouse. I like that it has a charging dock, so I can just plonk it there whenever I finish with it. Better mice exist, and so do worse ones. This one just does the job.",
      },
      {
        name: "Ziigaat Nuo",
        spec: "10mm LCP",
        note: "Got it for cheap, sounds great.",
        why: "I used to go deep into audiophile stuff, but these days I don't really care. The Ziigaat Nuo ranked among the best at its price point, and I happened to find someone selling it for really cheap, so I bought it. I never have to think about IEMs anymore.",
      },
      {
        name: "Custom Earbuds",
        spec: "-",
        note: "A local audio guy made these. I wear them when I don't want to go deaf.",
        why: "Back when I did audiophile stuff, I ordered these from a local custom earbud maker. I don't know how he does it, but he nailed it. They sound exactly how I requested.",
      },
      {
        name: "TOZO Aerosound 3",
        spec: "TWS",
        note: "I use it a lot while travelling.",
        why: "I mostly wanted something practical, so I bring it with me whenever I travel. I don't have much else to say about it, other than that it does pretty well for its price.",
      },
    ],
  },
  {
    slug: "software",
    title: "software",
    kicker: "I work with these tools every day",
    items: [
      {
        name: "Neovim",
        spec: "Text Editor",
        note: "I've trusted this good ol' editor since I started my career.",
        href: "https://neovim.io",
        why: "I started on Vim out of stubbornness. Everyone called Vim hard, and I wanted to prove they only meant people who gave up early. Neovim basically modernises Vim and adds a bunch of things. I used it for years as my main editor before I went all in on AI-assisted coding. Now I only open it for quick script edits when I already have a terminal open.",
      },
      {
        name: "Zed",
        spec: "Text Editor",
        note: "No GUI editor feels faster",
        href: "https://zed.dev",
        why: "I've followed this project since it first emerged, and few projects excite me more. Now I use it as my main editor when I edit something serious, like this website. I still handcode for fun and for when I need very granular control. It feels fun and fast to use. I'd highly recommend it.",
      },
      {
        name: "TypeScript",
        spec: "Typed JavaScript",
        note: "Agents speak it best",
        href: "https://www.typescriptlang.org",
        why: "I build pretty much anything with it, really. I like it more these days because of things like Effect, and because AI trained on so much of it that it writes it well. It has tradeoffs, though, and I've accepted its shortcomings for its benefits. I use other languages when the situation calls for it, but I usually pick TypeScript first.",
      },
      {
        name: "Effect",
        spec: "The only correct way of writing TypeScript",
        note: "Honestly, if you haven't used it, try it",
        href: "https://effect.website",
        why: "You basically get a whole ass system for TypeScript. Just think of it as the 'standard library' for TypeScript. I've built all my projects with Effect for quite a long time now. Don't let the weird syntax fool you, just give it a try. Your agents will thank you.",
      },
      {
        name: "Alchemy",
        spec: "Infrastructure as Code",
        note: "It takes the pain out of managing infra",
        href: "https://alchemy.run",
        why: "It manages all the infra stuff for me. People have used IaC for a while, but Alchemy uses Effect, so it just feels very composable and natural compared to something like Terraform. You just write TypeScript.",
      },
      {
        name: "Foldkit",
        spec: "Frontend Framework",
        note: "It runs Effect in the browser.",
        href: "https://foldkit.dev",
        why: "I pretty much replaced React with Foldkit these days. I want Effect end to end, because a system this robust makes me enjoy writing TypeScript once again. I also love The Elm Architecture, which makes things simpler to reason about.",
      },
    ],
  },
  {
    slug: "agents",
    title: "agents",
    kicker: "These actually write the code, not me",
    items: [
      {
        name: "Claude Code",
        spec: "Coding Agent",
        note: "I mostly use it through Amp these days.",
        href: "https://claude.com/product/claude-code",
        why: "Most people default to it, so it probably ranks among the most used coding agents out there. I use it quite a bit these days, mostly through Amp, and for work stuff.",
      },
      {
        name: "Pi",
        spec: "Coding Agent",
        note: "Most of my coding happens here.",
        href: "https://pi.dev",
        why: "Think of it as the Vim of coding agents. It starts minimal but extends so stupidly far that you can build pretty much anything with it. I use it as my main agent for short tasks and quick things I need to do. It runs fast too.",
      },
      {
        name: "AmpCode",
        spec: "Coding Agent",
        note: "It runs this whole session.",
        href: "https://ampcode.com",
        why: "I pick this coding harness over the others. They always seem way ahead of their time, like, always. A lot of people call them the Porsche of coding agents, and I absolutely agree. You should try it out, especially their orbs. It really takes the pain out of coding agents.",
      },
      {
        name: "OpenCode Go",
        spec: "Model Subscription",
        note: "Few options give you cheaper LLM access",
        href: "https://opencode.ai/go",
        why: "I bet it made coding agents more accessible for a lot of people. It costs really little and gives you generous limits.",
      },
    ],
  },
  {
    slug: "camera",
    title: "camera",
    kicker: "I take pictures with these",
    items: [
      {
        name: "Fujifilm X-T20",
        spec: "7Artisans 25mm f/1.8",
        note: "I love this camera so much.",
        why: "I chose Fujifilm because it looks sexy and has great colour science, things like film simulation and whatnot. I mostly shoot street photography with it. I do it as a hobby when I get bored of asking LLMs to write code for me.",
      },
      {
        name: "Tecno Camon 50 Ultra",
        spec: "Sony LYT 700C",
        note: "I point and shoot with it when I don't have my camera with me",
        why: "My phone happens to also have a decent camera. It doesn't amaze me, because I don't like computational photography, the same reason I don't like the iPhone camera, but it does the job when I need it. What do you expect from a phone camera lol.",
      },
    ],
  },
];
