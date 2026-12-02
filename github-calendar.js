class GitHubCalendar extends HTMLElement {
  connectedCallback() {
    if (this.timer) return;
    this.attachShadow({ mode: 'open' });
    this.data = null;
    this.lastFetch = 0;
    this.render();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 60 * 60 * 1000);
    this.onVisible = () => {
      if (!document.hidden && Date.now() - this.lastFetch > 60 * 60 * 1000) this.refresh();
    };
    document.addEventListener('visibilitychange', this.onVisible);
  }
  disconnectedCallback() {
    clearInterval(this.timer);
    this.timer = null;
    this.controller?.abort();
    document.removeEventListener('visibilitychange', this.onVisible);
  }
  async refresh() {
    if (this.loading) return;
    this.loading = true;
    this.controller = new AbortController();
    const timeout = setTimeout(() => this.controller.abort(), 15000);
    try {
      const response = await fetch('https://github-contributions-api.jogruber.de/v4/shrutipanjwani?y=last', { signal: this.controller.signal });
      if (!response.ok) throw new Error('Contribution feed unavailable');
      const data = await response.json();
      if (!Array.isArray(data.contributions) || !data.contributions.length ||
          !Number.isInteger(data.total?.lastYear) || data.total.lastYear < 0 ||
          !data.contributions.every(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && Number.isInteger(d.count) && d.count >= 0 && Number.isInteger(d.level) && d.level >= 0 && d.level <= 4)) throw new Error('Invalid contribution data');
      this.data = data;
      this.lastFetch = Date.now();
      this.failed = false;
    } catch (error) {
      if (!this.isConnected) return;
      this.failed = true;
    } finally {
      clearTimeout(timeout);
      this.loading = false;
      if (this.isConnected) this.render();
    }
  }
  render() {
    const colors = ['#252723', '#0e4429', '#006d32', '#26a641', '#39d353'];
    const days = this.data ? [...this.data.contributions].sort((a,b) => a.date.localeCompare(b.date)) : [];
    const offset = days.length ? new Date(days[0].date + 'T00:00:00Z').getUTCDay() : 0;
    const columns = Math.ceil((days.length + offset) / 7) || 53;
    const width = columns * 12;
    let previousMonth = -1;
    const months = [], squares = [];
    days.forEach((day, i) => {
      const date = new Date(day.date + 'T00:00:00Z');
      const x = Math.floor((i + offset) / 7) * 12;
      const y = ((i + offset) % 7) * 12 + 23;
      const month = date.getUTCMonth();
      if (month !== previousMonth) {
        if (x < width - 25 && date.getUTCDate() <= 7) months.push(`<text x="${x}" y="12">${date.toLocaleString('en-US', {month:'short',timeZone:'UTC'})}</text>`);
        previousMonth = month;
      }
      squares.push(`<rect x="${x}" y="${y}" width="10" height="10" rx="2" fill="${colors[day.level]}"><title>${day.count} contributions on ${day.date}</title></rect>`);
    });
    const total = this.data ? `${this.data.total.lastYear.toLocaleString()} contributions in the last year` : this.failed ? 'Contributions unavailable right now' : 'Loading contributions…';
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block;max-width:660px;margin:0 auto;color:#e9e7e1;font-family:Geist,Arial,sans-serif;text-align:left}
        header{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:20px}
        a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:5px}a:focus-visible{outline:2px solid #e9e7e1;outline-offset:5px}
        h2{font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:28px;font-weight:400;margin:0}p{font-size:12px;color:#a09e96;margin:0}
        .scroll{overflow-x:auto;padding-bottom:6px}svg{display:block;width:100%;min-width:550px;height:auto}text{font:10px Geist,Arial,sans-serif;fill:#a09e96}
        .legend{display:flex;justify-content:flex-end;align-items:center;gap:4px;font-size:10px;color:#a09e96;margin-top:8px}.swatch{width:9px;height:9px;border-radius:2px}
        .notice{margin-top:12px;font-size:11px}.placeholder{height:108px;display:flex;align-items:center}
        @media(max-width:550px){header{display:block}header p{margin-top:8px}.scroll{scrollbar-width:thin}}
      </style>
      <section aria-label="GitHub contributions">
        <header><h2><a href="https://github.com/shrutipanjwani" target="_blank" rel="noopener noreferrer">GitHub</a></h2><p role="status">${total}</p></header>
        ${this.data ? `<div class="scroll" tabindex="0" role="region" aria-label="Contribution calendar, scroll horizontally on small screens"><svg viewBox="0 0 ${width} 107" role="img" aria-label="${total}"><title>Daily GitHub contributions for shrutipanjwani</title>${months.join('')}${squares.join('')}</svg></div><div class="legend"><span>Less</span>${colors.map(c=>`<span class="swatch" style="background:${c}"></span>`).join('')}<span>More</span></div>` : `<div class="placeholder"><p><a href="https://github.com/shrutipanjwani" target="_blank" rel="noopener noreferrer">View contributions on GitHub</a></p></div>`}
        ${this.failed && this.data ? '<p class="notice">Showing the last loaded contributions. Refresh temporarily unavailable.</p>' : ''}
      </section>`;
  }
}
customElements.define('github-calendar', GitHubCalendar);
