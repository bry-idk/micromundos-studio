export interface AlertOptions {
  title?: string;
  msg: string;
  sub?: string;
  showProgress?: boolean;
  showActions?: boolean;
  lockClose?: boolean;
}

export class ModalController {
  private readonly alertModal: HTMLElement;
  private readonly alertTitle: HTMLElement;
  private readonly alertMsg: HTMLElement;
  private readonly alertSub: HTMLElement;
  private readonly alertProgWrap: HTMLElement;
  private readonly alertActions: HTMLElement;
  private readonly btnAlertClose: HTMLElement;
  private readonly shortcutsModal: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly toastText: HTMLElement;
  private toastTimer: number | null = null;

  constructor() {
    this.alertModal = document.getElementById('alert-modal')!;
    this.alertTitle = document.getElementById('alert-title')!;
    this.alertMsg = document.getElementById('alert-msg')!;
    this.alertSub = document.getElementById('alert-sub')!;
    this.alertProgWrap = document.getElementById('alert-progress-wrap')!;
    this.alertActions = document.getElementById('alert-actions')!;
    this.btnAlertClose = document.getElementById('btn-alert-close')!;
    this.shortcutsModal = document.getElementById('shortcuts-modal')!;
    this.toastEl = document.getElementById('bp-toast')!;
    this.toastText = document.getElementById('bp-toast-text')!;

    this.btnAlertClose.addEventListener('click', () => this.closeAlert());
    document.getElementById('btn-shortcuts-close')?.addEventListener('click', () => this.closeShortcuts());
    this.shortcutsModal.addEventListener('click', e => {
      if (e.target === this.shortcutsModal) this.closeShortcuts();
    });
  }

  openAlert(opts: AlertOptions): void {
    this.alertTitle.textContent = opts.title ?? 'SYSTEM ALERT';
    this.alertMsg.textContent = opts.msg;
    this.alertSub.textContent = opts.sub ?? '';
    this.alertProgWrap.style.display = opts.showProgress ? 'flex' : 'none';
    this.alertActions.style.display = opts.showActions ? 'grid' : 'none';
    this.btnAlertClose.style.visibility = opts.lockClose ? 'hidden' : 'visible';
    this.alertModal.classList.add('open');
  }

  closeAlert(): void {
    this.alertModal.classList.remove('open');
  }

  updateProgress(pct: number, timeText: string): void {
    const bar = document.getElementById('rec-progress-bar');
    const pctEl = document.getElementById('rec-pct-text');
    const timeEl = document.getElementById('rec-time-text');
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
    if (timeEl) timeEl.textContent = timeText;
  }

  toggleShortcuts(): void {
    this.shortcutsModal.classList.toggle('open');
  }

  closeShortcuts(): void {
    this.shortcutsModal.classList.remove('open');
  }

  toast(msg: string): void {
    this.toastText.textContent = msg;
    this.toastEl.classList.add('show');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 2500);
  }
}
