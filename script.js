// Aditi Talekar — portfolio interactions

(function () {
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('primaryNav');
  const menuBtn = document.getElementById('menuBtn');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header gets a background once we leave the hero + scroll progress bar */
  const scrollBar = document.getElementById('scrollProgress');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
    if (scrollBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scrollBar.style.transform = `scaleX(${pct})`;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* mobile menu */
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'Menu';
      });
    });
  }

  /* active nav link */
  const sections = [...document.querySelectorAll('section[id]')];
  const links = [...nav.querySelectorAll('a')];

  const heroEl = document.querySelector('.hero');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) =>
            link.classList.toggle('is-active', link.hash === '#' + entry.target.id)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));

    if (heroEl) {
      const heroVisObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            heroEl.classList.toggle('is-offscreen', !entry.isIntersecting);
          });
        },
        { threshold: 0 }
      );
      heroVisObs.observe(heroEl);
    }

    /* render all sections immediately so nothing lags behind on scroll */
    const reveals = document.querySelectorAll('.reveal');
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* pre-decode images near and ahead of viewport without flooding GPU raster cache */
  const predecodeImages = () => {
    const imgs = [...document.images];
    const decodeImg = (im) => {
      if (im.dataset.decoded) return;
      im.dataset.decoded = '1';
      if (im.loading === 'lazy') im.loading = 'eager';
      im.decoding = 'async';
      if (im.decode) im.decode().catch(() => { });
    };

    const nearCutoff = window.innerHeight * 2.4;
    const remaining = [];
    imgs.forEach((im) => {
      if (im.getBoundingClientRect().top <= nearCutoff) {
        decodeImg(im);
      } else {
        remaining.push(im);
      }
    });

    if (remaining.length && 'IntersectionObserver' in window) {
      const imgObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            decodeImg(entry.target);
            imgObs.unobserve(entry.target);
          });
        },
        { rootMargin: '1600px 0px 1600px 0px', threshold: 0 }
      );
      remaining.forEach((im) => imgObs.observe(im));
    } else {
      remaining.forEach(decodeImg);
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', predecodeImages, { once: true });
  } else {
    predecodeImages();
  }

  /* ——— the smile ———
     a feathered mouth patch fades in slowly, holds, and eases back out,
     on an unhurried irregular loop so it never feels mechanical */
  const smile = document.querySelector('.smile');

  if (smile && !reduced) {
    const wait = (min, max) => min + Math.random() * (max - min);

    const cycle = () => {
      window.setTimeout(() => {
        smile.classList.add('is-smiling');
        window.setTimeout(() => {
          smile.classList.remove('is-smiling');
          window.setTimeout(cycle, wait(3600, 7200));
        }, wait(4800, 7600));
      }, wait(2200, 4200));
    };

    cycle();
  }

  /* ——— animated stat counters (smooth count-up each time .stats enters view) ——— */
  const statsBox = document.querySelector('.stats');
  const statValues = [...document.querySelectorAll('.stat-value[data-count]')];
  const formatStat = (el, val) => {
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const pad = parseInt(el.dataset.pad || '0', 10);
    let txt = decimals ? val.toFixed(decimals) : String(Math.round(val));
    if (pad && !decimals) txt = txt.padStart(pad, '0');
    return txt;
  };
  if (statsBox && statValues.length && !reduced && 'IntersectionObserver' in window) {
    let rafId = 0;
    let inView = false;
    const animateStats = () => {
      if (rafId) cancelAnimationFrame(rafId);
      const start = performance.now();
      const duration = 1350;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        statValues.forEach((el) => {
          const target = parseFloat(el.dataset.count);
          el.textContent = formatStat(el, target * eased);
        });
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          statValues.forEach((el) => {
            el.textContent = formatStat(el, parseFloat(el.dataset.count));
          });
          rafId = 0;
        }
      };
      rafId = requestAnimationFrame(tick);
    };
    const statObs = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      if (visible && !inView) {
        inView = true;
        animateStats();
      } else if (!visible && inView) {
        inView = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        statValues.forEach((el) => {
          el.textContent = formatStat(el, 0);
        });
      }
    }, { threshold: 0.15 });
    statObs.observe(statsBox);
  } else {
    statValues.forEach((el) => {
      el.textContent = formatStat(el, parseFloat(el.dataset.count));
    });
  }

  /* ——— work & recognition live filters ——— */
  const workBtns = [...document.querySelectorAll('[data-work-filter]')];
  const projectCards = [...document.querySelectorAll('.projects .project')];
  const workCount = document.getElementById('workCount');
  const syncOddLastCard = () => {
    const visible = projectCards.filter((card) => !card.classList.contains('is-hidden'));
    projectCards.forEach((card) => card.classList.remove('project--wide'));
    if (visible.length % 2 === 1) {
      visible[visible.length - 1].classList.add('project--wide');
    }
  };
  if (projectCards.length) syncOddLastCard();
  if (workBtns.length && projectCards.length) {
    workBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.workFilter;
        workBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        let shown = 0;
        projectCards.forEach((card) => {
          const tags = (card.dataset.tags || '').split(/\s+/);
          const match = filter === 'all' || tags.includes(filter);
          card.classList.toggle('is-hidden', !match);
          if (match) {
            card.classList.add('is-in');
            shown += 1;
          }
        });
        syncOddLastCard();
        if (workCount) {
          workCount.textContent = `Showing ${shown} ${shown === 1 ? 'build' : 'builds'}`;
        }
      });
    });
  }

  const recBtns = [...document.querySelectorAll('[data-rec-filter]')];
  const recGroups = [...document.querySelectorAll('[data-rec-group]')];
  if (recBtns.length && recGroups.length) {
    recBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.recFilter;
        recBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        recGroups.forEach((group) => {
          const show = filter === 'all' || group.dataset.recGroup === filter;
          group.classList.toggle('is-hidden', !show);
        });
      });
    });
  }

  /* ——— hero, nav & footer anchor smooth navigation ——— */
  document.querySelectorAll('.hero-pop[href^="#"], .mobile-pop[href^="#"], header a[href^="#"], .footer a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href.length < 2) return;
      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (!target) return;
      e.preventDefault();

      const recGroup = target.closest('[data-rec-group]');
      if (recGroup && recGroup.classList.contains('is-hidden')) {
        const allRecBtn = document.querySelector('[data-rec-filter="all"]');
        if (allRecBtn) allRecBtn.click();
      }

      document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => el.classList.add('is-in'));

      target.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });

      if (targetId === 'claude-cert') {
        target.classList.remove('is-spotlight');
        void target.offsetWidth;
        target.classList.add('is-spotlight');
        window.setTimeout(() => target.classList.remove('is-spotlight'), 2200);
      }
    });
  });

  /* ——— one-click copy email ——— */
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const email = btn.dataset.copyEmail;
      try {
        await navigator.clipboard.writeText(email);
      } catch (_) {
        const tmp = document.createElement('input');
        tmp.value = email;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      btn.classList.add('is-copied');
      btn.textContent = 'Copied ✓';
      window.setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.textContent = label;
      }, 2200);
    });
  });

  /* ——— project detail modal (2-col grid cards -> case study dialog) ——— */
  const PROJECT_DETAILS = {
    'grozi': {
      kicker: 'Runner-up · PromptWars × TechVanza',
      title: 'GROZI: Smart Inventory. Smarter Commerce',
      intro: 'Solo hackathon implementation of ShopSense: an AI-powered store inventory and hyperlocal promo assistant that reads stock levels, predicts what will move, and drafts local offers that sell inventory before it stalls.',
      links: [
        { label: 'View live project', href: 'https://grozi-shopsense.vercel.app/', live: true },
        { label: 'Repository', href: 'https://github.com/Aditieraa/GROZI-ShopSense' }
      ],
      mediaNote: 'Live looping product walkthrough · Built solo in a hackathon sprint.',
      galleryType: 'single',
      video: {
        src: 'assets/grozi-demo.mp4',
        poster: 'assets/grozi.webp',
        caption: 'GROZI · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'Local grocery and neighborhood retail merchants track perishables and slow-moving stock manually, reacting only after items expire or sit unsold on shelves.',
      whatItDoes: [
        'Live inventory triage: reads storefront stock and categorizes fast-moving vs. slow or at-risk items',
        'Demand & sell-through forecasting: flags items likely to stall so merchants can act before expiry',
        'Hyperlocal promo generator: writes targeted local offers, QR promos, and WhatsApp deals tailored to nearby shoppers',
        'Zero-friction solo storefront: responsive customer and merchant workspace deployed cleanly on Vercel'
      ],
      howItWorks: 'Combines structured stock-level tracking with demand prioritization rules and generative promo synthesis in a responsive storefront web app deployed on Vercel.',
      tech: ['AI inventory', 'Hyperlocal promos', 'Solo build', '0 → 1']
    },
    'rootly': {
      kicker: '2nd Place · Code Crafters 3.0',
      title: 'Rootly',
      intro: 'Diagnostic EdTech platform tracing why students struggle across five conceptual depths from advanced down to fundamentals, turning raw assessment answers into actionable remediation paths.',
      links: [
        { label: 'View live project', href: 'https://rootlyfinal.onrender.com/', live: true },
        { label: 'Repository', href: 'https://github.com/Aditieraa/RootlyFinal' },
        { label: 'Core Engine', href: 'https://github.com/Aditieraa/Rootly' }
      ],
      mediaNote: 'Live looping product walkthrough.',
      galleryType: 'single',
      video: {
        src: 'assets/rootly-demo.mp4',
        poster: 'assets/rootly-landing.webp',
        caption: 'Rootly · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'Traditional quizzes score students right or wrong without pinpointing whether a mistake comes from a surface slip or a broken foundational prerequisite three levels deeper.',
      whatItDoes: [
        'Multi-depth diagnostic probing: tests understanding across 5 cognitive tiers from advanced down to fundamentals',
        'Root-cause knowledge mapping: visualizes mastered, weak, missing, and misconceived topics via heatmaps and D3 dependency graphs',
        'Personalized AI remediation: pairs visual gap diagnostics with an interactive AI Professor and 5-language voice tutor',
        'Guided student flow: organizes cohort segmentation, saved diagnostics history, and adaptive learning paths'
      ],
      howItWorks: 'Built with React 18, Vite, TypeScript, Tailwind, and Radix UI with Recharts & D3 dependency visualizations, backed by Supabase Auth & Postgres, Groq & Gemini inference, and n8n workflow orchestration.',
      tech: ['React 18', 'Vite', 'TypeScript', 'Tailwind', 'Radix UI', 'Recharts & D3', 'Supabase', 'Groq & Gemini', 'n8n']
    },
    'rapidreach': {
      kicker: '3rd Place · TechVanza · Full-Stack & Figma UI/UX Case Study',
      title: 'RapidReach',
      intro: 'Last-mile navigation intelligence that converts vague, unstructured spoken or landmark-based Indian addresses into exact dispatch coordinates with multilingual voice guidance, paired with its 5-screen Figma SaaS product & marketing UI/UX website.',
      links: [
        { label: 'View live project', href: 'https://rapidreach-3w184f.freebuff.site/', live: true },
        { label: 'Repository', href: 'https://github.com/Aditieraa/RapidReach' },
        { label: 'Open Figma Prototype', href: 'https://www.figma.com/make/SLdf2alahqhY3SgFhnYvkO/Smart-Address-Intelligence-Website?t=76MAggC76XpA8xjq-20&fullscreen=1' }
      ],
      mediaNote: 'Live looping product walkthrough.',
      galleryType: 'single',
      video: {
        src: 'assets/rapidreach-demo.mp4',
        poster: 'assets/rapidreach.webp',
        caption: 'RapidReach · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'In Indian last-mile delivery, addresses often rely on colloquial landmarks, regional phrasing, and mixed scripts that standard geocoders fail to pinpoint, and enterprise buyers need immediate clarity on how an NLP geocoder turns raw strings into reliable dispatch coordinates.',
      whatItDoes: [
        'Unstructured address parser: extracts structured road, locality, and landmark entities from noisy voice or text inputs',
        '7-step geocoding waterfall: resolves coordinates with confidence scoring, OpenStreetMap dispatch pins, and regional fallback',
        'Multilingual voice routing: delivers turn-by-turn Marathi and multilingual audio guidance for riders',
        'Figma SaaS design system: presents 99.8% accuracy, <50ms latency, dark Bento capability cards, and 5-step pipeline visuals'
      ],
      howItWorks: 'A React frontend communicates with a Python Flask API orchestrating Llama 3.3, NLTK preprocessing, translation layers, and OpenStreetMap dispatch pins, complemented by a responsive auto-layout SaaS product design system crafted in Figma.',
      tech: ['React', 'Flask', 'Llama 3.3', 'NLTK', 'OpenStreetMap', 'Figma UI/UX', 'SaaS Landing System']
    },
    'nexa': {
      kicker: 'Multi-Agent SaaP · Executive Analytics & Canva Pitch Deck',
      title: 'Nexa Executive Intelligence',
      intro: 'A multi-agent executive control tower where six specialized AI agents analyze SME operational data to surface hidden signals, run predictive forecasts, and recommend concrete actions, paired with its Canva investor pitch deck and system architecture visuals.',
      links: [],
      mediaNote: 'Platform UI alongside 4 Canva pitch deck & system architecture slides. Click any view to zoom.',
      galleryType: 'multi',
      images: [
        { src: 'assets/nexa-landing.webp', alt: 'NEXA landing page: See the signal. Move with clarity. with six agent roles orbiting the NEXA core', caption: '01 · NEXA Multi-Agent Control Tower UI' },
        { src: 'assets/canva-nexa-1-problem.webp', alt: 'Canva slide: The Problem, 95% of SMEs Are Flying Blind across overstocking, revenue loss, and churn', caption: '02 · Canva Pitch Deck: SME Problem Framing' },
        { src: 'assets/canva-nexa-2-platform.webp', alt: 'Canva slide: Introducing Nexa, Your AI Executive Advisory Board showing 6 specialized agents', caption: '03 · Canva Pitch Deck: AI Advisory Ecosystem' },
        { src: 'assets/canva-nexa-3-flowchart.webp', alt: 'Canva flowchart slide: From Data to Decisions across ingestion, ML forecasting, and CEO actions', caption: '04 · System Visual: Data-to-Decisions Flowchart' },
        { src: 'assets/canva-nexa-4-stack.webp', alt: 'Canva slide: Technology Stack & Why Nexa Stands Out comparing descriptive vs predictive analytics', caption: '05 · System Visual: Tech Stack & Differentiation' }
      ],
      problem: 'Growing SMEs sit on fragmented spreadsheets across sales, marketing, inventory, finance, and HR, spotting margin leaks or churn risks only after quarters close, while technical multi-agent ML systems lose non-technical founders without clear visual storytelling.',
      whatItDoes: [
        'Six-agent advisory board: coordinates Marketing, Sales, Inventory, Finance, HR, and CEO specialist agents in one control tower',
        'Predictive executive intelligence: combines operational telemetry with XGBoost, LSTM, and Prophet demand and risk forecasts',
        'Natural-language decision briefs: converts cross-department anomalies into clear, prioritized daily executive actions',
        'Canva pitch deck & system visuals: pairs the live product with an investor presentation framing SME gaps and agent workflows'
      ],
      howItWorks: 'Built across a React + TypeScript interface and Node.js / Express.js service layer connected to Supabase and Python forecasting pipelines (XGBoost, LSTM, and Prophet), with investor pitch slides and architecture diagrams authored in Canva.',
      tech: ['React', 'TypeScript', 'Node.js', 'Express.js', 'Supabase', 'Python', 'XGBoost', 'LSTM', 'Prophet', 'Canva Pitch Deck', 'System Diagrams']
    },
    'beyond-horizon': {
      kicker: 'Electrowiz 2026 & Code-a-thon 2.0 · AI & IoT',
      title: 'Beyond Horizon',
      intro: 'An AI/ML space and earth intelligence observatory unifying live atmospheric seeing metrics, lunar and aurora forecasts, interactive sky maps, cosmic weather alerts, and an automated n8n Groq AI workflow across IoT hardware, web software, and mobile.',
      links: [
        { label: 'View live project', href: 'https://beyond-horizon-neural-ninjas.onrender.com/', live: true },
        { label: 'Software repo', href: 'https://github.com/Aditieraa/beyond-horizon-final' },
        { label: 'IoT repo', href: 'https://github.com/Aditieraa/BEYOND-FINAL-ELECTROWIZZ' },
        { label: 'Mobile repo', href: 'https://github.com/Aditieraa/beyond-mobile-app' }
      ],
      mediaNote: 'Live looping product walkthrough.',
      galleryType: 'single',
      video: {
        src: 'assets/beyond-horizon-demo.mp4',
        poster: 'assets/beyond-horizon-2.webp',
        caption: 'Beyond Horizon · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'Astronomical visibility, solar/geomagnetic telemetry, local atmospheric sensors, and earth-impact indicators normally live across scattered scientific feeds.',
      whatItDoes: [
        'Sky clarity & lunar window tracking: combines local atmospheric transparency indices with optimal stargazing observation windows',
        'Space-weather telemetry: monitors solar flare activity, KP aurora OVATION forecasts, and radiation levels in real time',
        'Automated AI alert pipeline: synthesizes cosmic and local conditions via webhook-driven n8n and Groq Chat Model agents',
        'Cross-platform sync: connects live IoT environmental sensors, web observatory dashboards, and mobile companion apps'
      ],
      howItWorks: 'React & TypeScript frontend paired with Python telemetry services, external space-weather feeds, hardware sensor streams, and an automated n8n + Groq AI workflow.',
      tech: ['React', 'TypeScript', 'Python', 'n8n & Groq AI', 'IoT Sensors', 'Space Weather APIs']
    },
    'truthlens-ai': {
      kicker: 'Multi-Modal Deepfake Detection · XAI & Forensics',
      title: 'TruthLens AI',
      intro: 'An end-to-end multi-modal deepfake detection system built to verify what we see and hear by identifying AI-generated and manipulated content across Images, Videos, Audio, and Text.',
      links: [
        { label: 'View live project', href: 'https://truthlens-setlk6.freebuff.site', live: true }
      ],
      mediaNote: 'Live looping product walkthrough.',
      galleryType: 'single',
      video: {
        src: 'assets/truthlens-demo.mp4',
        poster: 'assets/truthlens-preview.webp',
        caption: 'TruthLens AI · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'With the rapid rise of synthetic media, detecting manipulated photos, videos, voice clones, and AI text requires inspecting mathematical signals and clear forensic reasoning rather than trusting a single black-box score.',
      whatItDoes: [
        'Multi-modal verification: detects AI-generated and manipulated content across images, video, audio, and text',
        'Hybrid forensic ensemble: pairs Gemini/Groq, DeepFace, and Resemble AI with mathematical checks (entropy, FFT, Laplacian variance)',
        'Explainable authenticity scoring: outputs real-time confidence scores with XAI reasoning and highlights suspicious segments',
        'Forensic reporting & resilience: generates downloadable PDF analysis reports backed by built-in ensemble fallbacks'
      ],
      howItWorks: 'Frontend engineered with React, TypeScript, and Tailwind CSS paired with a Python FastAPI backend (OpenCV, Librosa, scikit-learn), Gemini & Groq LLMs, DeepFace, Resemble AI, and Supabase Auth & database.',
      tech: ['React', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'OpenCV', 'Librosa', 'scikit-learn', 'Gemini & Groq LLMs', 'DeepFace', 'Resemble AI', 'Supabase', 'Explainable AI (XAI)']
    },
    'ai-model-hub': {
      kicker: 'LLM Benchmarking · Data Engineering & Full-Stack Analytics',
      title: 'AI Model Intelligence Hub',
      intro: 'An interactive LLM benchmarking and decision dashboard analyzing 188 AI models across 37 creators including GPT-5.2, Claude Opus 4.5, Gemini 3 Pro/Flash, DeepSeek V3.2, Llama 4 Scout, and Grok 4.',
      links: [],
      mediaNote: '12 live analytics & architecture views captured from the working build. Click any view to zoom.',
      galleryType: 'multi',
      images: [
        { src: 'assets/llm-hub-01.webp', alt: 'AI Model Intelligence Hub home dashboard summarizing 188 total models, 37 creators, 23.55 average intelligence, and top model GPT-5.2', caption: '01 · Home & KPI Overview' },
        { src: 'assets/llm-hub-02.webp', alt: 'AI Model Intelligence Hub curated top recommendations (Best Overall, Budget, Speed, Latency, Longest Context)', caption: '02 · Top Picks & Filters' },
        { src: 'assets/llm-hub-03.webp', alt: 'AI Model Intelligence Hub sortable model comparison table across creators', caption: '03 · Full Sortable Model Table' },
        { src: 'assets/llm-hub-04.webp', alt: 'AI Model Intelligence Hub Charts tab showing value scatter plot and creator averages', caption: '04 · Value, Creator & Speed Charts' },
        { src: 'assets/llm-hub-05.webp', alt: 'AI Model Intelligence Hub context window size distribution and Elite performance bands', caption: '05 · Context & Performance Bands' },
        { src: 'assets/llm-hub-06.webp', alt: 'AI Model Intelligence Hub Dataset Processing Overview detailing column normalization and feature engineering', caption: '06 · Dataset Preprocessing Pipeline' },
        { src: 'assets/llm-hub-07.webp', alt: 'AI Model Intelligence Hub Algorithms breakdown covering ranking heuristics and grouped aggregation', caption: '07 · Scoring & Routing Logic' },
        { src: 'assets/llm-hub-08.webp', alt: 'AI Model Intelligence Hub Head to Head side-by-side matrix of Top 15 models', caption: '08 · Head-to-Head Compare View' },
        { src: 'assets/llm-hub-09.webp', alt: 'AI Model Intelligence Hub full Top 15 Models leaderboard comparison', caption: '09 · Top 15 Models Matrix' },
        { src: 'assets/llm-hub-10.webp', alt: 'AI Model Intelligence Hub Rankings tab displaying curated model picks alongside Top 5 lists', caption: '10 · Rankings & Top 5 Lists' },
        { src: 'assets/llm-hub-11.webp', alt: 'AI Model Intelligence Hub Top 10 bar charts and full Creator Leaderboard', caption: '11 · Creator Leaderboard & Charts' },
        { src: 'assets/llm-hub-12.webp', alt: 'AI Model Intelligence Hub Insights tab answering natural-language dataset questions', caption: '12 · Insights Q&A Engine' }
      ],
      problem: 'Selecting the right foundation model requires weighing intelligence scores against context length, pricing, token throughput, and latency across nearly two hundred rapidly changing releases.',
      whatItDoes: [
        'Automated dataset pipeline: cleans raw benchmark CSVs, parses context-window sizes, and computes value and responsiveness scores',
        'Interactive comparison views: provides multi-filter curated top picks, full sortable model tables, and Creator Leaderboards',
        'Head-to-Head & elite banding: compares Top 15 models side by side across quality, speed, latency, and pricing',
        'Insights Q&A engine: routes natural-language dataset questions directly to computed rankings and statistical summaries'
      ],
      howItWorks: 'Built around a cached Python preprocessing pipeline feeding structured feature tables, performance banding cutoffs, interactive visualizations, and heuristic question routing.',
      tech: ['Python Pipeline', 'LLM Benchmarking', 'Feature Engineering', 'Interactive Charts', 'Data Visualisation', 'UI/UX Architecture']
    },
    'workstream': {
      kicker: 'Full-Stack Web UI · Figma-to-React & Vite',
      title: 'WorkStream Manager',
      intro: 'A unified React, TypeScript, and Vite productivity hub engineered from Figma designs into responsive views combining analytics curves, task prioritization, notes & journals, reading goals, and curated articles.',
      links: [
        { label: 'View live project', href: 'https://aditieraa.github.io/WorkStream-Manager', live: true },
        { label: 'Repository', href: 'https://github.com/Aditieraa/WorkStream-Manager' }
      ],
      mediaNote: 'Live looping product walkthrough.',
      galleryType: 'single',
      video: {
        src: 'assets/workstream-demo.mp4',
        poster: 'assets/workstream-1.webp',
        caption: 'WorkStream Manager · Live Interactive Walkthrough'
      },
      images: [],
      problem: 'Knowledge workers constantly bounce between separate apps for task boards, daily focus charts, scratchpad notes, and reading queues.',
      whatItDoes: [
        'Unified productivity hub: brings daily KPIs, weekly productivity curves, and category time-distribution charts together',
        'Task & completion workspace: tracks prioritized to-dos, status updates, and completion rates in real time',
        'Split-pane notes & reading progress: organizes scratchpad journals alongside yearly reading goals and streak tracking',
        'Curated articles library: pairs a filterable knowledge feed with Figma-faithful responsive layouts built in React + Vite'
      ],
      howItWorks: 'Translated end-to-end from Figma component specs into modular React + TypeScript components bundled cleanly with Vite and Tailwind CSS.',
      tech: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Data Visualisation', 'Figma-to-Code']
    },
    'cipherflow': {
      kicker: '3D Interactive Web Game · Team Thunder Tribe · Horizon Hackathon',
      title: 'CipherFlow',
      intro: 'A cinematic 3D Mastermind-style cipher-breaking web game built in TypeScript (84.7%), Vite, Tailwind CSS, and Spline 3D, deployed on Vercel with tactical decode difficulties, challenge links, and an interactive fighter hangar.',
      links: [
        { label: 'View live project', href: 'https://cipher-flow-thunder-tribe-horizon-h.vercel.app', live: true },
        { label: 'Repository', href: 'https://github.com/Aditieraa/CipherFlow-Thunder-Tribe-Horizon-Hackathon' },
        { label: 'Aura Variant', href: 'https://github.com/Aditieraa/cipherflow-aura-protocol' }
      ],
      mediaNote: 'Click any screen to zoom into the 3D hangar and gameplay views.',
      galleryType: 'multi',
      images: [
        { src: 'assets/cipherflow-1.webp', alt: 'CipherFlow protocol launcher showing Initiate, Operative, and Cipher difficulty modes', caption: '01 · Decode Protocol & Challenge Builder' },
        { src: 'assets/cipherflow-2.webp', alt: 'CipherFlow 3D fighter selection interface featuring EVA Spline 3D avatar with combat stats', caption: '02 · EVA 3D Fighter Select (Spline)' },
        { src: 'assets/cipherflow-3.webp', alt: 'CipherFlow Fighters hangar spotlighting VIKI 3D model with Proficient and Redemption abilities', caption: '03 · VIKI 3D Fighter Hangar' },
        { src: 'assets/cipherflow-4.webp', alt: 'CipherFlow full 3D tactical arena combining live Spline EVA character stage with protocol selection', caption: '04 · Interactive 3D Tactical Arena' }
      ],
      problem: 'Logic deduction puzzles often feel visually flat in the browser rather than creating an engaging tactical atmosphere with replayable social challenges.',
      whatItDoes: [
        'Tactical deduction modes: delivers Initiate, Operative, and Cipher decode levels with live feedback and scoring timers',
        'Shareable challenge builder: encodes custom ciphers into shareable hash links paired with a global leaderboard',
        'Interactive 3D fighter hangar: embeds Spline 3D character stages (EVA & VIKI) with combat stat comparisons and abilities',
        'Responsive tactical HUD: engineered in TypeScript (84.7%), React, Vite, and Tailwind CSS for smooth 3D interaction'
      ],
      howItWorks: 'Written primarily in TypeScript with React, Vite, and Tailwind CSS rendering embedded Spline 3D scenes over a responsive HUD.',
      tech: ['TypeScript (84.7%)', 'React & Vite', 'Tailwind CSS', 'Spline 3D', 'Game UI/UX', 'Vercel']
    },
    'fitness-trainer': {
      kicker: 'Computer Vision · Desktop App',
      title: 'Real Time AI Fitness Trainer',
      intro: 'A desktop computer vision coach that tracks full-body posture landmarks via webcam, counts repetitions automatically, and overlays live biomechanical form feedback for squats, planks, and push-ups.',
      links: [],
      mediaNote: 'Click screenshot to enlarge the live pose skeleton and VS Code runtime.',
      galleryType: 'single',
      images: [
        { src: 'assets/fitness-trainer-app.webp', alt: 'The Real Time AI Fitness Trainer running in VS Code beside its Python source with squat pose skeleton and form cues', caption: 'Real-Time Pose Skeleton, Rep Counter & Form Cues' }
      ],
      problem: 'Solo home workouts lack immediate posture correction, making beginners prone to shallow reps or poor joint alignment without a trainer watching.',
      whatItDoes: [
        'Webcam pose estimation: extracts real-time 2D/3D body joint landmarks from standard webcam video via MediaPipe',
        'Biomechanical angle math: computes joint angles with NumPy to validate squat depth, push-up alignment, and plank stability',
        'Live form & rep overlay: renders real-time repetition counters, movement stage tags, and posture cues on the video stream',
        'Zero-wearable feedback: runs locally in Python + OpenCV without requiring external fitness hardware'
      ],
      howItWorks: 'Python application combining OpenCV video capture and rendering with MediaPipe Pose landmark detection and NumPy trigonometric angle thresholds.',
      tech: ['Python', 'OpenCV', 'MediaPipe', 'NumPy']
    },
    'rain-app': {
      kicker: 'Mobile App Development · Flutter & Dart',
      title: 'Rain App: Weather Monitoring Application',
      intro: 'Cross-platform Flutter mobile application engineered under MVC architecture with GetX state management, real-time meteorological feeds via Open-Meteo, offline Isar NoSQL caching, background sync, interactive maps, AMOLED themes, multi-language support, and home widgets.',
      links: [],
      mediaNote: 'All 14 live Android UI screens captured across onboarding, forecasts, maps, themes, and widgets. Click any phone to zoom.',
      galleryType: 'phones',
      images: [
        { src: 'assets/rain-mobile-01.webp', alt: 'Rain App Flutter onboarding screen', caption: '01 · Onboarding' },
        { src: 'assets/rain-mobile-02.webp', alt: 'Rain App main weather dashboard', caption: '02 · Weather Home' },
        { src: 'assets/rain-mobile-03.webp', alt: 'Rain App sunny weather theme screen', caption: '03 · Sunny State UI' },
        { src: 'assets/rain-mobile-04.webp', alt: 'Rain App detailed hourly weather variables grid', caption: '04 · Hourly Metrics' },
        { src: 'assets/rain-mobile-05.webp', alt: 'Rain App extended 12-day weather forecast', caption: '05 · 12-Day Forecast' },
        { src: 'assets/rain-mobile-06.webp', alt: 'Rain App saved cities manager', caption: '06 · Saved Cities' },
        { src: 'assets/rain-mobile-07.webp', alt: 'Rain App geolocation setup modal', caption: '07 · Geolocation' },
        { src: 'assets/rain-mobile-08.webp', alt: 'Rain App regional weather map across Mumbai and Navi Mumbai', caption: '08 · Regional Map' },
        { src: 'assets/rain-mobile-09.webp', alt: 'Rain App street-level OpenStreetMap zoom', caption: '09 · Street Map' },
        { src: 'assets/rain-mobile-10.webp', alt: 'Rain App create location sheet', caption: '10 · Add Location' },
        { src: 'assets/rain-mobile-11.webp', alt: 'Rain App appearance settings with AMOLED toggle', caption: '11 · AMOLED & Themes' },
        { src: 'assets/rain-mobile-12.webp', alt: 'Rain App units and data preferences menu', caption: '12 · Units & Data' },
        { src: 'assets/rain-mobile-13.webp', alt: 'Rain App localization multi-language sheet', caption: '13 · Multi-Language' },
        { src: 'assets/rain-mobile-14.webp', alt: 'Rain App home screen widget customization sheet', caption: '14 · Home Widget' }
      ],
      problem: 'Users need accurate hourly/12-day forecasts and radar maps that launch instantaneously offline while adapting across regions, units, languages, and dark AMOLED displays.',
      whatItDoes: [
        'Detailed meteorological feeds: tracks hourly UV, dewpoint, visibility, gusts, humidity, and 12-day forecasts via Open-Meteo',
        'Offline-first NoSQL sync: caches saved city forecasts in Isar NoSQL with background updates scheduled via Workmanager',
        'Interactive regional maps: renders OpenStreetMap radar/weather layers with street-level zoom and geolocation lookup',
        'Adaptive Material 3 experience: includes Light/Dark/AMOLED themes, unit controls, multi-language support, and home widgets'
      ],
      howItWorks: 'Built in Flutter & Dart using GetX MVC state separation, Dio networking against Open-Meteo & geocoding APIs, Isar NoSQL offline persistence, and Workmanager background updates.',
      tech: ['Flutter', 'Dart', 'GetX (MVC)', 'Open-Meteo API', 'Dio HTTP', 'Isar NoSQL', 'Workmanager', 'Material 3']
    },
    'disaster-prep-figma': {
      kicker: 'Figma Mobile & Web UI/UX · SafeGuard Academy',
      title: 'Disaster Preparedness Education App',
      intro: 'Cross-platform mobile iOS app and web portal designed in Figma for India disaster readiness, blending gamified hazard learning rings, immersive VR/AR evacuation drills, localized alerts, and 1-tap panic tools.',
      links: [
        { label: 'Open Figma Prototype', href: 'https://www.figma.com/make/Mi8MjFqWIfwqzStTeZsmme/Disaster-Preparedness-Education-App?t=QE7AMY5Py3Tj78Xc-20&fullscreen=1', live: true }
      ],
      mediaNote: '7 iOS mobile screens crafted in Figma. Click any screen to zoom.',
      galleryType: 'phones',
      images: [
        { src: 'assets/figma-safeguard-1.webp', alt: 'SafeGuard Academy iOS onboarding welcome screen', caption: '01 · Welcome' },
        { src: 'assets/figma-safeguard-2.webp', alt: 'SafeGuard Academy preparedness dashboard with points and badges', caption: '02 · Dashboard' },
        { src: 'assets/figma-safeguard-3.webp', alt: 'SafeGuard Academy Mumbai monsoon safety alerts screen', caption: '03 · Alerts & Actions' },
        { src: 'assets/figma-safeguard-4.webp', alt: 'SafeGuard Academy Emergency Tools screen with Panic Alert button', caption: '04 · Panic Tools' },
        { src: 'assets/figma-safeguard-5.webp', alt: 'SafeGuard Academy VR/AR immersive earthquake and fire evacuation drills', caption: '05 · VR/AR Drills' },
        { src: 'assets/figma-safeguard-6.webp', alt: 'SafeGuard Academy Learning Modules screen with hazard category filters', caption: '06 · Learn Modules' },
        { src: 'assets/figma-safeguard-7.webp', alt: 'SafeGuard Academy Profile screen displaying rank, streak, and achievements', caption: '07 · Learner Profile' }
      ],
      problem: 'Disaster readiness drills in schools are often infrequent and theoretical, while urgent emergency tools need zero cognitive friction under stress.',
      whatItDoes: [
        'Student & teacher access flow: pairs a clean web login portal with a dark-violet native iOS learning app',
        'Gamified readiness tracking: motivates learners through points, badges, progress rings, streaks, and hazard category modules',
        'Immersive VR/AR emergency drills: walks students through interactive earthquake and fire evacuation scenarios',
        '1-tap crisis tools: embeds localized Mumbai monsoon safety alerts and hold-to-trigger SOS, location, and flashlight utilities'
      ],
      howItWorks: 'Crafted in Figma across unified mobile iOS and desktop web design tokens for intuitive emergency ergonomics and educational progression.',
      tech: ['Figma', 'Mobile iOS UI/UX', 'Web Auth Portal', 'Gamified EdTech', 'Emergency UX']
    },
    'finverse': {
      kicker: 'Stitch by Google UI/UX · FinTech Product Design',
      title: 'Finverse: Gamified Financial Life Simulator',
      intro: 'End-to-end dark-mode personal finance game UI crafted in Stitch by Google: a split Login & Onboarding experience introducing career-path XP quests alongside a Main Game Dashboard featuring Aura Twin AI financial advisory.',
      links: [],
      mediaNote: 'Click canvas to inspect full-resolution onboarding and game dashboard views.',
      galleryType: 'single',
      images: [
        { src: 'assets/stitch-finverse.webp', alt: 'Stitch by Google design canvas for Finverse Login & Onboarding and Main Game Dashboard with Aura Twin AI', caption: '01 · Stitch by Google Canvas: Onboarding & Main Game Dashboard' }
      ],
      problem: 'Personal finance apps often intimidate young adults with dry banking spreadsheets rather than teaching trade-offs through safe interactive simulation.',
      whatItDoes: [
        'Gamified career onboarding: guides young adults through interactive career-path XP quests and financial life-event choices',
        'Real-time net worth telemetry: tracks simulated net worth growth (+15%), monthly expense ratios, and investment returns',
        'Aura Twin AI coach: embeds contextual financial guidance directly inside the interactive game dashboard',
        'Dark-mode FinTech design system: generated in Stitch by Google and connected to an interactive Replit web prototype'
      ],
      howItWorks: 'Generated and refined as a cohesive dark-mode UI system in Stitch by Google and connected to an interactive Replit web deployment.',
      tech: ['Stitch by Google', 'UI/UX Design', 'Gamified FinTech', 'AI Assistant UX', 'Dark Mode System']
    },
    'graphic-design-suite': {
      kicker: 'Canva Brand Identity, Posters & Print Design',
      title: 'Graphic Design & Visual Communication Suite',
      intro: 'Personal brand identity, technical awareness graphics, and print collateral created in Canva, spanning the bespoke AT serif-and-script monogram, academic Cybersecurity posters, CyberAware habits infographics, and festive print invitations.',
      links: [],
      mediaNote: '4 brand, awareness & print pieces. Click any piece to inspect full screen.',
      galleryType: 'posters',
      images: [
        { src: 'assets/canva-monogram-at.webp', alt: 'Aditi Talekar AT monogram logomark combining serif A and warm gold script T', caption: '01 · AT Personal Brand Monogram' },
        { src: 'assets/canva-cybersecurity-poster.webp', alt: 'Cybersecurity research and awareness poster designed for Department of Information Technology, Vidyalankar Polytechnic', caption: '02 · Cybersecurity Technical Poster' },
        { src: 'assets/canva-vastushanti-invite.webp', alt: 'VastuShanti festive emerald green and gold floral print invitation designed in Canva', caption: '03 · VastuShanti Festive Print Card' },
        { src: 'assets/canva-cyberaware.webp', alt: 'CyberAware: Stay one click ahead, six habits that keep you safe online infographic poster', caption: '04 · CyberAware Infographic Poster' }
      ],
      problem: 'Each communication context, from personal branding to security checklists and cultural invitations, calls for distinct typography, hierarchy, and visual mood.',
      whatItDoes: [
        'Personal brand monogram: pairs classical serif lettering with a warm gold script stroke in a signature AT identity mark',
        'CyberAware visual guide: distills six everyday digital safety habits into a scannable infographic poster',
        'Department research posters: frames technical cybersecurity concepts cleanly for Vidyalankar Polytechnic IT',
        'Festive print collateral: balances emerald-green and gold floral print hierarchy in celebratory invitation cards'
      ],
      howItWorks: 'Designed in Canva with careful typographic pairing, grid discipline, color contrast tuning, and print/digital export calibration.',
      tech: ['Canva', 'Brand Identity', 'Typography', 'Technical Poster', 'Print & Social Collateral']
    },
    'canva-editorial-lookbook': {
      kicker: 'Canva Editorial & Lookbook · 6-Slide Presentation',
      title: 'Creative Designer Lookbook: Megan Fox Editorial',
      intro: 'A six-spread magazine-style presentation created in Canva, blending high-fashion crimson editorial framing, torn-paper portrait collages, chronological career storytelling, expressive typography, and editorial zine layouts.',
      links: [
        { label: 'View on Canva', href: 'https://canva.link/ig6ofu370bvcujt', live: true },
        { label: 'Open Full PDF Deck', href: 'Red%20Clean%20Fashion%20Designer%20Portfolio%20Presentation%20(1).pdf' }
      ],
      mediaNote: 'All 6 widescreen spreads from the presentation. Click any spread to zoom full screen.',
      galleryType: 'multi',
      images: [
        { src: 'assets/canva-fashion-1.webp', alt: 'Editorial cover spread: Creative Designer Work for Megan Fox by Aditi Talekar', caption: '01 · Editorial Cover Spread' },
        { src: 'assets/canva-fashion-2.webp', alt: 'Needs No Introduction torn-paper collage spread with crimson portrait split', caption: '02 · Collage & Portrait Split' },
        { src: 'assets/canva-fashion-3.webp', alt: 'Her Story visual brand timeline spread spanning 1999 to 2026 campaigns', caption: '03 · Career & Brand Timeline' },
        { src: 'assets/canva-fashion-4.webp', alt: 'Expressive editorial typography spread featuring Glossy, Provocative, Campy, Polarising, Self-Aware', caption: '04 · Expressive Typography' },
        { src: 'assets/canva-fashion-5.webp', alt: 'Lethal, Ethereal, Face Card monochrome portrait rhythm spread', caption: '05 · Monochrome Portrait Strip' },
        { src: 'assets/canva-fashion-6.webp', alt: 'Work of Art SpotLight 24/7 editorial zine layout combining commentary and collage', caption: '06 · Editorial Zine Commentary' }
      ],
      problem: 'Presenting editorial lookbooks and visual direction demands cohesive pacing across cover impact, collage layering, historical brand mapping, and long-form editorial balance rather than repeating one rigid slide template.',
      whatItDoes: [
        'High-fashion cover direction: pairs tall editorial serif typography against layered crimson silk textures',
        'Torn-paper collage layouts: balances cutout photography with intentional asymmetric negative space',
        'Visual brand timeline: maps multi-decade campaign milestones alongside clean monochrome portrait strips',
        'Long-form editorial pacing: unifies lookbook zine spreads, color contrast calibration, and Canva + PDF delivery'
      ],
      howItWorks: 'Authored in Canva using custom typographic pairing, layered cutout compositing, asymmetric grid pacing, and print/widescreen color contrast control, linked both on Canva and as a full downloadable deck.',
      tech: ['Canva', 'Editorial Direction', 'Lookbook Design', 'Magazine Typography', 'Collage Composition', 'Visual Storytelling']
    },
    'ds-aids-notebooks': {
      kicker: 'Google Colab · Kaggle ML · NVIDIA DLI · AI/DS Research Suite',
      title: 'Data Science & AI/DS Research Notebooks',
      intro: 'A curated suite of 21 Google Colab notebooks alongside Kaggle Climate Change Indicators (1961–2022) and the 100%-completed NVIDIA Deep Learning Institute course on Developing With NVIDIA Omniverse, spanning Deep Learning (CNN & RNN/LSTM traffic-sign classifiers), Computer Vision (OpenCV Haar Cascades), Fuzzy Logic & Bayesian Networks, PySpark big-data analytics, 3D USD Stage workflows, GeoPandas 2050 warming projections, Unsupervised K-Means & Hierarchical clustering, statistical hypothesis testing, and exploratory data visualization.',
      links: [],
      mediaNote: '7 extracted Colab charts, 4 Climate Change Indicators visuals, and the NVIDIA DLI Omniverse USD completion lab. Scroll down inside this dialog to inspect and open all 21 Colab notebooks.',
      galleryType: 'multi',
      images: [
        { src: 'assets/ds-aids-cnn.webp', alt: 'CNN training and validation accuracy curve across 15 epochs on GTSRB traffic signs', caption: '01 · Deep CNN Training & Validation Accuracy (DSEXP6)' },
        { src: 'assets/ds-aids-confusion.webp', alt: '43-class Traffic Sign Recognition confusion matrix heatmap', caption: '02 · 43-Class GTSRB Confusion Matrix (DSEXP6)' },
        { src: 'assets/ds-aids-dendrogram.webp', alt: 'Hierarchical clustering dendrogram across global country indicators', caption: '03 · Hierarchical Clustering Dendrogram (Country Data)' },
        { src: 'assets/ds-aids-clusters.webp', alt: 'K-Means scatter plot of Exports vs GDP per capita across 4 country clusters', caption: '04 · K-Means Clusters: Exports vs GDP per Capita' },
        { src: 'assets/ds-aids-fuzzy.webp', alt: 'Mamdani fuzzy control system membership defuzzification for wash time', caption: '05 · Mamdani Fuzzy Washing Control (scikit-fuzzy)' },
        { src: 'assets/ds-aids-pyspark.webp', alt: 'PySpark GDP boxplot grouped by year from 2000 to 2015', caption: '06 · PySpark Big Data Analytics & Year Boxplot' },
        { src: 'assets/ds-aids-eda.webp', alt: 'Top 10 Most Visited Famous Places horizontal Seaborn bar chart', caption: '07 · Top 10 World Famous Places 2024 EDA' },
        { src: 'assets/climate-1-dist.webp', alt: 'Kaggle Climate Change Indicators F2021 summary statistics and histogram with KDE curve', caption: '08 · Climate Change (1961–2022): F2021 KDE Distribution' },
        { src: 'assets/climate-2-top20.webp', alt: 'Horizontal barplot of Top 20 Countries by Climate Indicator in 2021', caption: '09 · Climate Change: Top 20 Countries Ranking (2021)' },
        { src: 'assets/climate-3-heatmap.webp', alt: 'Country-by-year climate indicator heatmap across 1961 to 2022', caption: '10 · Climate Change: 1961–2022 Anomaly Heatmap' },
        { src: 'assets/climate-4-boxplot.webp', alt: 'Seaborn boxplot of Climate Indicators across all years highlighting interquartile range and outliers', caption: '11 · Climate Change: All-Years Spread & Outliers' },
        { src: 'assets/nvidia-omniverse-dli.webp', alt: 'NVIDIA Deep Learning Institute An Introduction to Developing With NVIDIA Omniverse 100% completion progress and USD Explorer 3D Stage lab', caption: '12 · NVIDIA DLI: Developing With NVIDIA Omniverse (100% Completed)' }
      ],
      problem: 'Real-world data science and AI engineering spans the full spectrum from multi-decade climate anomalies and 3D simulation scenes to statistical assumptions, fuzzy uncertainty handling, causal probabilistic graphs, and deep neural architectures, requiring hands-on notebooks and labs validated across real datasets.',
      whatItDoes: [
        'Deep Learning, Vision & NVIDIA Omniverse: trains TensorFlow CNN and RNN/LSTM traffic-sign classifiers (43 GTSRB classes), builds OpenCV Haar Cascade detection, and completes 100% of NVIDIA DLI Omniverse USD Explorer & Kit App Template workflows',
        'Soft Computing & Bayesian Graphs: models causal DAGs (pgmpy), Interval Type-2 Fuzzy Systems (pyit2fls), Mamdani controllers (scikit-fuzzy), and FuzzySet algebra',
        'Climate Change Indicators (1961–2022) ML: reshapes Kaggle country-year data, fits 2050 Linear/Polynomial warming projections (+1.5°C, +2°C, +2.5°C thresholds), runs KMeans trajectory clustering, and maps intensity with GeoPandas',
        'Big Data, Recommenders & Stats: builds PySpark analytics pipelines, TMDB weighted movie rankings, K-Means/hierarchical country clustering, and SciPy Shapiro-Wilk/ANOVA/t-tests'
      ],
      howItWorks: 'Built and executed interactively across Google Colab (TensorFlow/Keras, OpenCV, PySpark, scikit-learn, SciPy, Pandas, Seaborn, Matplotlib, GeoPandas, pgmpy, pyit2fls, scikit-fuzzy) and the NVIDIA Deep Learning Institute Omniverse Kit/USD Explorer environment.',
      notebooks: [
        {
          group: 'Kaggle Climate ML & NVIDIA DLI Certified Lab',
          items: [
            { title: 'Climate Change Indicators (1961–2022) · Kaggle ML', desc: 'Melted country-year climate tables, GeoPandas regional warming maps, 2050 Linear/Polynomial regression (+1.5°C, +2°C, +2.5°C thresholds), and KMeans warming trajectory clustering (High rise, Medium early, Medium recent, Low rise). See charts 08–11 above.' },
            { title: 'Developing With NVIDIA Omniverse · NVIDIA DLI (100%)', desc: 'Completed 100% of the NVIDIA Deep Learning Institute self-paced lab covering Kit App Templates, USD Explorer 3D Stage authoring, and NVIDIA Assets composition. See visual 12 above.' }
          ]
        },
        {
          group: 'Deep Learning & Computer Vision (3 Notebooks)',
          items: [
            { title: 'Deep CNN Traffic Sign Classifier (43 GTSRB Classes)', desc: 'Multi-block CNN achieving high validation accuracy with full 43x43 confusion matrix evaluation (DSEXP6.ipynb).', href: 'https://colab.research.google.com/drive/1sZEn_Eb4tRU_obJxZPn5rH43Dw7ehF74?usp=sharing' },
            { title: 'RNN / LSTM Sequence Model on GTSRB Signs', desc: 'Recurrent Neural Network pipeline classifying sequential traffic sign image features (EXP7RNN_DS.ipynb).', href: 'https://colab.research.google.com/drive/1Wm1nIWt6JtbM3nOZuAPaNxqBQ_aavQI1?usp=sharing' },
            { title: 'Haar Cascade Face Recognition', desc: 'Pre-trained OpenCV Haar Cascade multi-image facial detection pipeline (imagerecognize.ipynb).', href: 'https://colab.research.google.com/drive/1vP_BaUkZoz8x9RkzEabGjEMcqRvOBGPz?usp=sharing' }
          ]
        },
        {
          group: 'Soft Computing, Fuzzy Logic & Bayesian Networks (4 Notebooks)',
          items: [
            { title: 'Discrete Bayesian Belief Network', desc: 'Causal DAG modeling and conditional probability inference using pgmpy (exp1DS.ipynb).', href: 'https://colab.research.google.com/drive/1d8lUkNNlU9Re0BdHsTh8-Bp8g9ZQDMGQ?usp=sharing' },
            { title: 'Interval Type-2 Fuzzy Logic System', desc: 'Uncertain footprint-of-uncertainty inference and membership plotting with pyit2fls (DSLabExp3.ipynb).', href: 'https://colab.research.google.com/drive/1Qot7shepd_HtUAbkkpX8H5IWkVG9qSTC?usp=sharing' },
            { title: 'Smart Washing Machine Fuzzy Controller', desc: 'Mamdani rule base and centroid defuzzification over dirt, grease, and wash time via scikit-fuzzy (DSExp4.ipynb).', href: 'https://colab.research.google.com/drive/1dWx1THzNL5JdiYNsNcFvOL4F1hAsYHuk?usp=sharing' },
            { title: 'Custom Fuzzy Set Algebra Engine', desc: 'Object-oriented FuzzySet union, intersection, complement, and algebraic operations in Python (DSEXP5.ipynb).', href: 'https://colab.research.google.com/drive/1Zgq8W6akHQ7Umt0tzeoUTh2gz489F7AU?usp=sharing' }
          ]
        },
        {
          group: 'Unsupervised ML, Recommender & PySpark (4 Notebooks)',
          items: [
            { title: 'Country Socioeconomic Clustering', desc: 'Elbow optimization, K-Means (k=4), and Hierarchical Dendrograms on global Country-data (unsupervised-learning-on-country-data.ipynb).', href: 'https://colab.research.google.com/drive/1sFR9kiBxeSl7FYU5Df6979yMQaT0P1NM?usp=sharing' },
            { title: 'Unsupervised Pattern Discovery on Sklearn Datasets', desc: 'Feature inspection and unsupervised clustering on scikit-learn benchmark datasets (Copy of Exp8.ipynb).', href: 'https://colab.research.google.com/drive/1qerxEyMhlHmODEmQ3xC3NG8hh_pZyZUZ?usp=sharing' },
            { title: 'TMDB 5000 Weighted Movie Recommender', desc: 'IMDB Bayesian weighted rating formula ranking 5,000 TMDB films by confidence score (Copy of Exp 9.ipynb).', href: 'https://colab.research.google.com/drive/1KDeSVjcFkr02LLkpHaouodfJXyHW6w54?usp=sharing' },
            { title: 'PySpark Big Data Analytics & 14 Visuals', desc: 'Distributed SparkSession transformations bridged with Pandas/Matplotlib trend & GDP charts (Copy of Exp No 10.ipynb).', href: 'https://colab.research.google.com/drive/1vdiwGdw33f3KTj0_1dNq_MgoOZIehVne?usp=sharing' }
          ]
        },
        {
          group: 'Statistical Inference & Model Evaluation (5 Notebooks)',
          items: [
            { title: 'Confusion Matrix, Precision & Train-Test Split', desc: 'Sklearn classification metrics and regression splitting on Headbrain data (exp7dspyl.ipynb).', href: 'https://colab.research.google.com/drive/14c8EOzpWPbo2UslP81KJgY8NAd3pilmK?usp=sharing' },
            { title: 'Shapiro-Wilk Normality & ANOVA Suite', desc: 'Distribution normality verification and multi-group variance testing via SciPy (exp5dspyl.ipynb).', href: 'https://colab.research.google.com/drive/1FUUdl5awk07TGl5CBPQixoFsEi3dtMmJ?usp=sharing' },
            { title: 'Hypothesis Testing: Shapiro, ANOVA & t-Test', desc: 'Extended parametric hypothesis testing comparing independent sample means (exp5version2dspyl.ipynb).', href: 'https://colab.research.google.com/drive/1pp4LmUQst0i5fkX-QG5774WLfWMIit-C?usp=sharing' },
            { title: 'Linear Modeling & Scatter Fit', desc: 'Predictive regression fitting and multi-panel trend plots on structured tabular data (exp6dspyl.ipynb).', href: 'https://colab.research.google.com/drive/1kG83F_DYhzK_txKnxmI_VVevIxrsFTg2?usp=sharing' },
            { title: 'Student Performance EDA & Z-Score Outliers', desc: 'Summary statistics and automated Z-score anomaly filtering on StudentPerformance (exp1dspy.ipynb).', href: 'https://colab.research.google.com/drive/1Y1C17QbN6LZesnqa1aGQse2KJyHWTP5z?usp=sharing' }
          ]
        },
        {
          group: 'Exploratory Data Analysis & Python Foundations (5 Notebooks)',
          items: [
            { title: 'Air Pollutant Analytics & Trend Visuals', desc: 'Multi-pollutant time aggregation and 6 diagnostic charts from Data Export (Untitled2.ipynb).', href: 'https://colab.research.google.com/drive/1aW-g-ZERYXoFeRx8ucoTV8WQtSZotmyW?usp=sharing' },
            { title: 'Job Salary Prediction Dataset EDA', desc: 'Seaborn distribution analysis across engineering and data job roles (exp3dspy.ipynb).', href: 'https://colab.research.google.com/drive/1Y_5HesEARVYqRmZmjsmkYyqObfRs6HJB?usp=sharing' },
            { title: 'World Famous Places 2024 Exploration', desc: 'Visitor volume rankings, location breakdowns, and split feature analysis (exp4dspy.ipynb).', href: 'https://colab.research.google.com/drive/1u2CgGXiiL8IT1wz04zJG74NCxPoz-WIA?usp=sharing' },
            { title: 'Contingency Tables & Grouped Bars', desc: 'Categorical cross-tabulation and frequency visualization workflows (exp2dspy.ipynb).', href: 'https://colab.research.google.com/drive/1D78_a22hxKTxp-BQetj6KE7_Lh3IIULM?usp=sharing' },
            { title: 'Python Statistical & Algorithmic Basics', desc: 'Core Python functions, number series, and Colab IO exercises (expspy.ipynb).', href: 'https://colab.research.google.com/drive/1mm0Zs9hZP8yXQjKG5-mK6tLGkTzc55AR?usp=sharing' }
          ]
        }
      ],
      tech: ['Python', 'TensorFlow / Keras', 'PySpark', 'scikit-learn', 'SciPy', 'GeoPandas', 'NVIDIA Omniverse (USD)', 'pgmpy', 'pyit2fls', 'scikit-fuzzy', 'OpenCV', 'Pandas & Seaborn']
    }
  };

  const pmodal = document.getElementById('projectModal');
  const pmClose = document.getElementById('pmodalClose');
  const pmKicker = document.getElementById('pmodalKicker');
  const pmTitle = document.getElementById('pmodalTitle');
  const pmLinks = document.getElementById('pmodalLinks');
  const pmIntro = document.getElementById('pmodalIntro');
  const pmGallery = document.getElementById('pmodalGallery');
  const pmMediaNote = document.getElementById('pmodalMediaNote');
  const pmProblem = document.getElementById('pmodalProblem');
  const pmWhat = document.getElementById('pmodalWhat');
  const pmHow = document.getElementById('pmodalHow');
  const pmNotebooksWrap = document.getElementById('pmodalNotebooksWrap');
  const pmNotebooks = document.getElementById('pmodalNotebooks');
  const pmTech = document.getElementById('pmodalTech');
  const pmDialog = pmodal ? pmodal.querySelector('.pmodal-dialog') : null;

  /* ——— built-in proof & gallery lightbox ——— */
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbCaption = document.getElementById('lightboxCaption');
  const lbCount = document.getElementById('lightboxCount');
  const lbExternal = document.getElementById('lightboxExternal');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbClose = document.getElementById('lightboxClose');

  let openLightboxFn = null;

  if (lightbox && lbImg) {
    let activeGroup = [];
    let activeIdx = 0;

    const getCaption = (img) => {
      const fig = img.closest('figure');
      const cap = fig ? fig.querySelector('figcaption') : null;
      if (cap && cap.textContent.trim()) return cap.textContent.trim();
      const card = img.closest('.cert-card');
      if (card) {
        const h3 = card.querySelector('h3');
        const meta = card.querySelector('.cert-meta');
        return [h3 && h3.textContent.trim(), meta && meta.textContent.trim()].filter(Boolean).join(' · ');
      }
      return img.alt || '';
    };

    const renderSlide = () => {
      const item = activeGroup[activeIdx];
      if (!item) return;
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbCaption.textContent = item.caption;
      lbCount.textContent = activeGroup.length > 1 ? `${activeIdx + 1} / ${activeGroup.length}` : 'Preview';
      if (item.href) {
        lbExternal.href = item.href;
        lbExternal.hidden = false;
      } else {
        lbExternal.hidden = true;
      }
      const multi = activeGroup.length > 1;
      lbPrev.hidden = !multi;
      lbNext.hidden = !multi;
    };

    const openLightbox = (group, idx) => {
      activeGroup = group;
      activeIdx = idx;
      renderSlide();
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    };
    openLightboxFn = openLightbox;

    const closeLightbox = () => {
      lightbox.hidden = true;
      if (!pmodal || pmodal.hidden) {
        document.body.style.overflow = '';
      } else if (pmClose) {
        pmClose.focus();
      }
    };

    const galleryImgs = [...document.querySelectorAll(
      '.tl-strip-grid img, .tl-bento-row img, .tl-cert img, .moments-grid img, .moments-duo-card img, .rec-shelf img, .cert-shot img, .cert-feature-img img'
    )];

    galleryImgs.forEach((img) => {
      const clickTarget = img.closest('a') || img;
      clickTarget.addEventListener('click', (e) => {
        e.preventDefault();
        const container = img.closest('.tl-bento, .tl-strip-grid, .moments-grid, .moments-duo-card, .cert-gallery, .cert-google-grid') || img.closest('figure, .cert-feature-split') || document.body;
        const siblings = [...container.querySelectorAll('img')].filter((el) => galleryImgs.includes(el));
        const list = (siblings.length ? siblings : [img]).map((el) => {
          const link = el.closest('a');
          return {
            src: el.currentSrc || el.src,
            alt: el.alt || '',
            caption: getCaption(el),
            href: link ? link.href : ''
          };
        });
        const idx = Math.max(0, siblings.indexOf(img));
        openLightbox(list, idx);
      });
    });

    lbPrev.addEventListener('click', () => {
      activeIdx = (activeIdx - 1 + activeGroup.length) % activeGroup.length;
      renderSlide();
    });
    lbNext.addEventListener('click', () => {
      activeIdx = (activeIdx + 1) % activeGroup.length;
      renderSlide();
    });
    lbClose.addEventListener('click', closeLightbox);
    lightbox.querySelectorAll('[data-lightbox-close]').forEach((el) => el.addEventListener('click', closeLightbox));
    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closeLightbox();
        return;
      }
      if (e.key === 'ArrowLeft' && activeGroup.length > 1) {
        activeIdx = (activeIdx - 1 + activeGroup.length) % activeGroup.length;
        renderSlide();
      }
      if (e.key === 'ArrowRight' && activeGroup.length > 1) {
        activeIdx = (activeIdx + 1) % activeGroup.length;
        renderSlide();
      }
    });
  }

  /* ——— interactive project detail modal behavior ——— */
  if (pmodal && pmTitle) {
    const closeProjectModal = () => {
      pmGallery.querySelectorAll('video').forEach((v) => {
        v.pause();
        v.loop = false;
        v.autoplay = false;
        v.currentTime = 0;
        v.removeAttribute('src');
        v.load();
      });
      pmGallery.innerHTML = '';
      pmodal.hidden = true;
      if (!lightbox || lightbox.hidden) {
        document.body.style.overflow = '';
      }
    };

    const openProjectModal = (slug) => {
      const data = PROJECT_DETAILS[slug];
      if (!data) return;

      if (data.kicker) {
        pmKicker.textContent = data.kicker;
        pmKicker.hidden = false;
      } else {
        pmKicker.hidden = true;
      }

      pmTitle.textContent = data.title;
      pmIntro.textContent = data.intro;

      pmLinks.innerHTML = '';
      if (data.links && data.links.length) {
        data.links.forEach((lk) => {
          const a = document.createElement('a');
          a.href = lk.href;
          a.target = '_blank';
          a.rel = 'noreferrer';
          if (lk.live) a.className = 'pmodal-link--live';
          a.textContent = `${lk.label} ↗`;
          pmLinks.appendChild(a);
        });
        pmLinks.hidden = false;
      } else {
        pmLinks.hidden = true;
      }

      pmGallery.className = 'pmodal-gallery';
      if (data.video) {
        pmGallery.classList.add('pmodal-gallery--single');
      } else if (data.galleryType === 'phones' || data.galleryType === 'posters') {
        pmGallery.classList.add('pmodal-gallery--phones');
      } else if (data.images.length > 1) {
        pmGallery.classList.add('pmodal-gallery--multi');
      } else {
        pmGallery.classList.add('pmodal-gallery--single');
      }

      pmGallery.querySelectorAll('video').forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      pmGallery.innerHTML = '';
      if (data.video) {
        const fig = document.createElement('figure');
        fig.className = 'pmodal-shot';
        const vid = document.createElement('video');
        vid.className = 'pmodal-video';
        vid.src = data.video.src;
        if (data.video.poster) vid.poster = data.video.poster;
        vid.autoplay = true;
        vid.loop = true;
        vid.muted = false;
        vid.defaultMuted = false;
        vid.removeAttribute('muted');
        vid.volume = 1;
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
        vid.controls = false;
        vid.removeAttribute('controls');
        vid.disablePictureInPicture = true;
        vid.setAttribute('disablepictureinpicture', '');
        vid.preload = 'auto';
        vid.addEventListener('contextmenu', (e) => e.preventDefault());
        fig.appendChild(vid);
        if (data.video.caption) {
          const cap = document.createElement('figcaption');
          cap.textContent = data.video.caption;
          fig.appendChild(cap);
        }
        pmGallery.appendChild(fig);
        const playAttempt = vid.play();
        if (playAttempt && typeof playAttempt.catch === 'function') {
          playAttempt.catch(() => {
            vid.muted = true;
            vid.play().catch(() => { });
          });
        }
      } else {
        const slideList = data.images.map((im) => ({
          src: im.src,
          alt: im.alt,
          caption: im.caption || im.alt,
          href: ''
        }));
        data.images.forEach((im, idx) => {
          const fig = document.createElement('figure');
          fig.className = 'pmodal-shot';
          const imgEl = document.createElement('img');
          imgEl.src = im.src;
          imgEl.alt = im.alt;
          imgEl.loading = 'eager';
          imgEl.decoding = 'sync';
          imgEl.addEventListener('click', () => {
            if (openLightboxFn) openLightboxFn(slideList, idx);
          });
          fig.appendChild(imgEl);
          if (im.caption) {
            const cap = document.createElement('figcaption');
            cap.textContent = im.caption;
            fig.appendChild(cap);
          }
          pmGallery.appendChild(fig);
        });
      }

      pmMediaNote.textContent = data.mediaNote || '';
      pmMediaNote.hidden = !data.mediaNote;

      pmProblem.textContent = data.problem;
      pmWhat.innerHTML = '';
      data.whatItDoes.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        pmWhat.appendChild(li);
      });
      pmHow.textContent = data.howItWorks;

      if (pmNotebooksWrap && pmNotebooks) {
        pmNotebooks.innerHTML = '';
        if (data.notebooks && data.notebooks.length) {
          data.notebooks.forEach((grp) => {
            const groupEl = document.createElement('div');
            groupEl.className = 'pmodal-nb-group';
            const h4 = document.createElement('h4');
            h4.className = 'pmodal-nb-group-title';
            h4.textContent = grp.group;
            groupEl.appendChild(h4);

            const gridEl = document.createElement('div');
            gridEl.className = 'pmodal-nb-grid';
            grp.items.forEach((nb) => {
              const card = document.createElement('div');
              card.className = 'pmodal-nb-item';

              const t = document.createElement('p');
              t.className = 'pmodal-nb-title';
              t.textContent = nb.title;

              const d = document.createElement('p');
              d.className = 'pmodal-nb-desc';
              d.textContent = nb.desc;

              card.appendChild(t);
              card.appendChild(d);
              if (nb.href) {
                const a = document.createElement('a');
                a.className = 'pmodal-nb-link';
                a.href = nb.href;
                a.target = '_blank';
                a.rel = 'noreferrer';
                a.textContent = 'Open Colab ↗';
                card.appendChild(a);
              }
              gridEl.appendChild(card);
            });
            groupEl.appendChild(gridEl);
            pmNotebooks.appendChild(groupEl);
          });
          pmNotebooksWrap.hidden = false;
        } else {
          pmNotebooksWrap.hidden = true;
        }
      }

      pmTech.innerHTML = '';
      data.tech.forEach((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        pmTech.appendChild(li);
      });

      if (pmDialog) pmDialog.scrollTop = 0;
      pmodal.hidden = false;
      document.body.style.overflow = 'hidden';
      pmClose.focus();
    };

    document.querySelectorAll('.projects .project[data-project]').forEach((card) => {
      const slug = card.dataset.project;
      card.addEventListener('click', (e) => {
        if (e.target.closest('a[href]')) return;
        openProjectModal(slug);
      });
    });

    pmClose.addEventListener('click', closeProjectModal);
    pmodal.querySelectorAll('[data-pmodal-close]').forEach((el) => el.addEventListener('click', closeProjectModal));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (lightbox && !lightbox.hidden) return;
      if (!pmodal.hidden) closeProjectModal();
    });
  }
})();
