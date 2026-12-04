import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { tap, map } from 'rxjs/operators';

import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class CoreService {
    constructor(private http: HttpClient) { }

    getStats(): Observable<any> {
        return this.http.get(`${environment.apiUrl}/dashboard/stats`).pipe(map((res: any) => res.data));
    }

    getPaymentStats(): Observable<any> {
        return this.http.get(`${environment.apiUrl}/dashboard/payments/stats`).pipe(map((res: any) => res.data));
    }

    getRevenueReport(days: number = 30): Observable<any> {
        return this.http.get(`${environment.apiUrl}/dashboard/reports/revenue?days=${days}`).pipe(map((res: any) => res.data));
    }

    // Generic CRUD
    getData(key: string, page: number = 1, limit: number = 10, filters: any = {}): Observable<any> {
        let endpoint = key;
        if (key === 'customers') endpoint = 'users?role=customer';
        if (key === 'payments') endpoint = 'admin/payments';

        let url = `${environment.apiUrl}/${endpoint}`;
        const separator = url.includes('?') ? '&' : '?';
        url += `${separator}page=${page}&limit=${limit}`;

        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null && value !== '') {
                url += `&${key}=${encodeURIComponent(String(value))}`;
            }
        }

        return this.http.get<any>(url);
    }

    addItem(key: string, item: any): Observable<any> {
        return this.http.post<any>(`${environment.apiUrl}/${key}/admin`, item);
    }

    getItem(key: string, id: any): Observable<any> {
        return this.http.get<any>(`${environment.apiUrl}/${key}/${id}`).pipe(map((res: any) => res.data));
    }

    updateOrderStatus(id: any, status: string): Observable<any> {
        return this.http.put<any>(`${environment.apiUrl}/orders/admin/${id}/status`, { status });
    }

    updateItem(key: string, id: any, updates: any): Observable<any> {
        return this.http.put<any>(`${environment.apiUrl}/${key}/admin/${id}`, updates);
    }

    deleteItem(key: string, id: any): Observable<any> {
        return this.http.delete<any>(`${environment.apiUrl}/${key}/admin/${id}`);
    }

    getSettings(): Observable<any> {
        return this.http.get(`${environment.apiUrl}/settings`).pipe(map((res: any) => res.data));
    }

    updateSettings(data: any): Observable<any> {
        return this.http.put(`${environment.apiUrl}/admin/settings`, data);
    }

    // Plus Membership plan (price, duration, hero + checkout texts)
    getMembershipPlan(): Observable<any> {
        return this.http.get(`${environment.apiUrl}/membership/plan`).pipe(map((res: any) => res.data));
    }

    updateMembershipPlan(plan: any): Observable<any> {
        return this.http.put(`${environment.apiUrl}/admin/membership/plan`, plan).pipe(map((res: any) => res.data));
    }

    // Header tools: notification bell feed and global search across modules
    getAdminNotifications(): Observable<any[]> {
        return this.http.get(`${environment.apiUrl}/admin/notifications`).pipe(map((res: any) => res.data || []));
    }

    globalSearch(q: string): Observable<any[]> {
        return this.http.get(`${environment.apiUrl}/admin/search`, { params: { q } }).pipe(map((res: any) => res.data || []));
    }

    uploadImage(file: File | Blob): Observable<any> {
        const formData = new FormData();
        formData.append('image', file);
        return this.http.post(`${environment.apiUrl}/upload`, formData).pipe(map((res: any) => res.data));
    }

    updateProfile(data: any): Observable<any> {
        return this.http.put<any>(`${environment.apiUrl}/users/profile`, data);
    }
}
