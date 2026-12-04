import { Component, ElementRef, EventEmitter, HostListener, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subject, Subscription, interval, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, filter, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { CoreService } from '../../services/core.service';
import { environment } from '../../../environments/environment';

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit, OnDestroy {
    @Output() toggleSidebar = new EventEmitter<void>();
    @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

    /** The search button is hidden on the dashboard. */
    onDashboard = false;

    // ── Global search ──
    searchOpen = false;
    searchQuery = '';
    searching = false;
    searchGroups: any[] = [];
    activeIndex = 0;
    private search$ = new Subject<string>();

    // ── Notifications ──
    notifOpen = false;
    notifications: any[] = [];
    notifLoading = false;
    private lastSeenAt = 0;
    private readIds = new Set<string>();

    private subs: Subscription[] = [];
    private static readonly POLL_MS = 60000;

    constructor(public auth: AuthService, private core: CoreService, private router: Router, private el: ElementRef) { }

    ngOnInit() {
        this.onDashboard = this.isDashboard(this.router.url);
        this.subs.push(this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
            this.onDashboard = this.isDashboard(e.urlAfterRedirects || e.url);
            this.closeSearch();
            this.notifOpen = false;
        }));

        this.subs.push(this.search$.pipe(
            debounceTime(250),
            distinctUntilChanged(),
            tap(q => { this.searching = q.length >= 2; if (q.length < 2) this.searchGroups = []; }),
            filter(q => q.length >= 2),
            switchMap(q => this.core.globalSearch(q).pipe(catchError(() => of([]))))
        ).subscribe(groups => {
            this.searchGroups = groups;
            this.activeIndex = 0;
            this.searching = false;
        }));

        this.loadReadState();
        this.loadNotifications();
        this.subs.push(interval(HeaderComponent.POLL_MS).subscribe(() => this.loadNotifications(true)));
    }

    ngOnDestroy() {
        this.subs.forEach(s => s.unsubscribe());
    }

    private isDashboard(url: string): boolean {
        const path = (url || '').split('?')[0].split('#')[0];
        return path === '/' || path === '' || path === '/dashboard';
    }

    get currentUser() {
        return this.auth.currentUserValue;
    }

    get userAvatar() {
        const user = this.currentUser;
        if (!user || (!user.image && !user.name)) return 'AD';

        if (user.image) {
            if (user.image.startsWith('http') || user.image.startsWith('data:image')) {
                return user.image;
            }
            return `${environment.uploadUrl}/${user.image}`;
        }

        // Initials fallback
        return user.name.substring(0, 2).toUpperCase();
    }

    // ── Search ──

    openSearch() {
        if (this.onDashboard) return;
        this.notifOpen = false;
        this.searchOpen = true;
        setTimeout(() => this.searchInput?.nativeElement.focus(), 0);
    }

    closeSearch() {
        this.searchOpen = false;
        this.searchQuery = '';
        this.searchGroups = [];
        this.searching = false;
        this.search$.next('');
    }

    onSearchInput() {
        this.search$.next(this.searchQuery.trim());
    }

    get flatResults(): any[] {
        return this.searchGroups.reduce((all, g) => all.concat(g.items), [] as any[]);
    }

    indexOf(item: any): number {
        return this.flatResults.indexOf(item);
    }

    onSearchKey(event: KeyboardEvent) {
        const total = this.flatResults.length;
        if (event.key === 'ArrowDown' && total) {
            event.preventDefault();
            this.activeIndex = (this.activeIndex + 1) % total;
            this.scrollActiveIntoView();
        } else if (event.key === 'ArrowUp' && total) {
            event.preventDefault();
            this.activeIndex = (this.activeIndex - 1 + total) % total;
            this.scrollActiveIntoView();
        } else if (event.key === 'Enter' && total) {
            event.preventDefault();
            this.openResult(this.flatResults[this.activeIndex]);
        } else if (event.key === 'Escape') {
            this.closeSearch();
        }
    }

    private scrollActiveIntoView() {
        setTimeout(() => this.el.nativeElement.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }), 0);
    }

    openResult(item: any) {
        if (!item?.link) return;
        this.closeSearch();
        this.router.navigateByUrl(item.link);
    }

    // ── Notifications ──

    private storageKey(): string {
        return `admin_notif_state_${this.currentUser?.id || 'anon'}`;
    }

    private loadReadState() {
        try {
            const raw = JSON.parse(localStorage.getItem(this.storageKey()) || '{}');
            // First visit: start from now, so the bell isn't full of old history
            this.lastSeenAt = Number(raw.lastSeenAt) || Date.now();
            this.readIds = new Set(Array.isArray(raw.readIds) ? raw.readIds : []);
            if (!raw.lastSeenAt) this.saveReadState();
        } catch {
            this.lastSeenAt = Date.now();
        }
    }

    private saveReadState() {
        try {
            localStorage.setItem(this.storageKey(), JSON.stringify({
                lastSeenAt: this.lastSeenAt,
                readIds: Array.from(this.readIds).slice(-200)
            }));
        } catch { }
    }

    loadNotifications(silent = false) {
        if (!this.currentUser) return;
        if (!silent) this.notifLoading = true;
        this.core.getAdminNotifications().subscribe({
            next: (items) => {
                this.notifications = items;
                this.notifLoading = false;
            },
            error: () => this.notifLoading = false
        });
    }

    isUnread(n: any): boolean {
        return new Date(n.created_at).getTime() > this.lastSeenAt && !this.readIds.has(n.key);
    }

    get unreadCount(): number {
        return this.notifications.filter(n => this.isUnread(n)).length;
    }

    toggleNotifications(event: Event) {
        event.stopPropagation();
        this.notifOpen = !this.notifOpen;
        if (this.notifOpen) this.loadNotifications(true);
    }

    markAllRead() {
        this.lastSeenAt = Date.now();
        this.readIds.clear();
        this.saveReadState();
    }

    openNotification(n: any) {
        this.readIds.add(n.key);
        this.saveReadState();
        this.notifOpen = false;
        if (n.link) this.router.navigateByUrl(n.link);
    }

    notifIcon(kind: string): { d: string; cls: string } {
        const icons: Record<string, { d: string; cls: string }> = {
            new_order: { d: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z', cls: 'bg-blue-50 text-blue-600' },
            vendor_accepted: { d: 'M5 13l4 4L19 7', cls: 'bg-green-50 text-green-600' },
            vendor_rejected: { d: 'M6 18L18 6M6 6l12 12', cls: 'bg-red-50 text-red-500' },
            completion_request: { d: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', cls: 'bg-amber-50 text-amber-600' },
            work_completed: { d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', cls: 'bg-emerald-50 text-emerald-600' },
            service_removed: { d: 'M20 12H4', cls: 'bg-gray-100 text-gray-500' },
            membership: { d: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z', cls: 'bg-purple-50 text-purple-600' },
            payment: { d: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z', cls: 'bg-teal-50 text-teal-600' },
            new_customer: { d: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z', cls: 'bg-gold/10 text-gold' }
        };
        return icons[kind] || icons['new_order'];
    }

    timeAgo(date: string): string {
        const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
        if (s < 60) return 'just now';
        const m = Math.floor(s / 60);
        if (m < 60) return `${m} min ago`;
        const h = Math.floor(m / 60);
        if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`;
        const d = Math.floor(h / 24);
        if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`;
        return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    /** Ctrl+K / Cmd+K opens search; clicks outside close the notification panel. */
    @HostListener('document:keydown', ['$event'])
    onKeydown(event: KeyboardEvent) {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.openSearch();
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: Event) {
        if (this.notifOpen && !this.el.nativeElement.querySelector('.notif-wrap')?.contains(event.target)) {
            this.notifOpen = false;
        }
    }
}
