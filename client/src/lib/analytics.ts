const SESSION_KEY = "daleel_analytics_session";

function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

function getSessionId(): string {
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = generateSessionId();
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

function getDeviceInfo(): { device: string; browser: string; os: string } {
  const ua = navigator.userAgent;
  
  let device = "desktop";
  if (/Mobile|Android|iPhone|iPad/.test(ua)) {
    device = /iPad/.test(ua) ? "tablet" : "mobile";
  }
  
  let browser = "unknown";
  if (ua.includes("Chrome") && !ua.includes("Edg")) browser = "chrome";
  else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "safari";
  else if (ua.includes("Firefox")) browser = "firefox";
  else if (ua.includes("Edg")) browser = "edge";
  
  let os = "unknown";
  if (ua.includes("Windows")) os = "windows";
  else if (ua.includes("Mac")) os = "macos";
  else if (ua.includes("Linux")) os = "linux";
  else if (ua.includes("Android")) os = "android";
  else if (/iPhone|iPad/.test(ua)) os = "ios";
  
  return { device, browser, os };
}

function getElementPath(element: HTMLElement): string {
  const path: string[] = [];
  let current: HTMLElement | null = element;
  
  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    if (current.id) {
      selector += `#${current.id}`;
    } else if (current.className) {
      const classes = current.className.split(" ").filter(c => c).slice(0, 2);
      if (classes.length) selector += `.${classes.join(".")}`;
    }
    path.unshift(selector);
    current = current.parentElement;
  }
  
  return path.slice(-4).join(" > ");
}

class Analytics {
  private initialized = false;
  private pageLoadTime = Date.now();
  private maxScrollDepth = 0;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const sessionId = getSessionId();
    const { device, browser, os } = getDeviceInfo();

    try {
      await fetch("/api/analytics/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userAgent: navigator.userAgent,
          referrer: document.referrer || null,
          landingPage: window.location.pathname,
          device,
          browser,
          os,
        }),
      });
    } catch (error) {
      console.debug("Analytics session init failed:", error);
    }

    this.setupEventListeners();
    this.trackPageView();
  }

  private setupEventListeners(): void {
    window.addEventListener("scroll", this.handleScroll.bind(this), { passive: true });
    document.addEventListener("click", this.handleClick.bind(this), true);
    window.addEventListener("beforeunload", this.sendPageDuration.bind(this));
    
    if (typeof window !== "undefined" && window.history) {
      const originalPushState = history.pushState;
      history.pushState = (...args) => {
        originalPushState.apply(history, args);
        setTimeout(() => this.trackPageView(), 0);
      };

      window.addEventListener("popstate", () => {
        setTimeout(() => this.trackPageView(), 0);
      });
    }
  }

  private handleScroll(): void {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;
    this.maxScrollDepth = Math.max(this.maxScrollDepth, scrollPercent);
  }

  private async handleClick(event: MouseEvent): Promise<void> {
    const target = event.target as HTMLElement;
    if (!target) return;

    const clickable = target.closest("button, a, [role='button'], input[type='submit'], [data-testid]");
    if (!clickable) return;

    const element = clickable as HTMLElement;
    const sessionId = getSessionId();

    const eventData = {
      sessionId,
      eventType: "click",
      eventCategory: this.getEventCategory(element),
      elementId: element.id || element.getAttribute("data-testid") || null,
      elementText: element.textContent?.trim().substring(0, 100) || null,
      elementPath: getElementPath(element),
      path: window.location.pathname,
      metadata: {
        tagName: element.tagName.toLowerCase(),
        href: element.getAttribute("href") || undefined,
      },
    };

    try {
      navigator.sendBeacon(
        "/api/analytics/event",
        JSON.stringify(eventData)
      );
    } catch {
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventData),
        keepalive: true,
      }).catch(() => {});
    }
  }

  private getEventCategory(element: HTMLElement): string {
    const tagName = element.tagName.toLowerCase();
    if (tagName === "a") return "navigation";
    if (tagName === "button" || element.getAttribute("role") === "button") return "action";
    if (tagName === "input") return "form";
    return "interaction";
  }

  async trackPageView(): Promise<void> {
    this.pageLoadTime = Date.now();
    this.maxScrollDepth = 0;

    const sessionId = getSessionId();
    
    try {
      await fetch("/api/analytics/pageview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          path: window.location.pathname,
          title: document.title,
          referrer: document.referrer || null,
        }),
      });
    } catch (error) {
      console.debug("Analytics page view failed:", error);
    }
  }

  private sendPageDuration(): void {
    const duration = Math.round((Date.now() - this.pageLoadTime) / 1000);
    const sessionId = getSessionId();

    try {
      navigator.sendBeacon(
        "/api/analytics/event",
        JSON.stringify({
          sessionId,
          eventType: "page_exit",
          eventCategory: "engagement",
          path: window.location.pathname,
          metadata: {
            duration,
            scrollDepth: this.maxScrollDepth,
          },
        })
      );
    } catch {
      // Fallback silently fails
    }
  }

  async trackEvent(eventType: string, category: string, metadata?: Record<string, any>): Promise<void> {
    const sessionId = getSessionId();

    try {
      await fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          eventType,
          eventCategory: category,
          path: window.location.pathname,
          metadata,
        }),
      });
    } catch (error) {
      console.debug("Analytics event tracking failed:", error);
    }
  }
}

export const analytics = new Analytics();

export function initAnalytics(): void {
  if (typeof window !== "undefined") {
    analytics.init();
  }
}
