import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CoreService } from '../../services/core.service';

@Component({
    selector: 'app-order-details',
    templateUrl: './order-details.component.html',
    styleUrls: ['./order-details.component.css']
})
export class OrderDetailsComponent implements OnInit {
    order: any;
    updatingStatus = false;
    statusMessage = '';
    statusError = false;

    // Values match the orders.order_status enum in the database
    statusOptions = [
        { value: 'pending', label: 'Pending', classes: 'hover:bg-gray-50 text-gray-600' },
        { value: 'confirmed', label: 'Confirmed', classes: 'hover:bg-yellow-50 text-yellow-600' },
        { value: 'shipped', label: 'Shipped', classes: 'hover:bg-blue-50 text-blue-600' },
        { value: 'delivered', label: 'Delivered', classes: 'hover:bg-green-50 text-green-600' },
        { value: 'cancelled', label: 'Cancelled', classes: 'hover:bg-red-50 text-red-600' }
    ];

    timelineSteps = [
        { label: 'Pending', index: 0 },
        { label: 'Confirmed', index: 1 },
        { label: 'Shipped', index: 2 },
        { label: 'Delivered', index: 3 }
    ];

    constructor(private route: ActivatedRoute, private core: CoreService) { }

    ngOnInit() {
        this.loadOrder(this.route.snapshot.params['id']);
    }

    private loadOrder(id: any) {
        this.core.getItem('orders', id).subscribe(order => {
            this.order = order;
            if (this.order) {
                this.order.orderStatus = String(this.order.order_status || 'pending').toLowerCase();
                this.order.customer = this.order.user_name || this.order.customer || 'Site Customer';
            }
        });
    }

    get orderStepIndex(): number {
        if (!this.order) return 0;
        switch (this.order.orderStatus) {
            case 'confirmed': return 1;
            case 'shipped': return 2;
            case 'delivered': return 3;
            case 'cancelled': return -1;
            default: return 0;
        }
    }

    get timelineProgress(): number {
        if (this.orderStepIndex === -1) return 0;
        return (this.orderStepIndex / (this.timelineSteps.length - 1)) * 100;
    }

    updateStatus(status: string) {
        if (!this.order || this.updatingStatus || this.order.orderStatus === status) return;
        this.updatingStatus = true;
        this.statusMessage = '';

        this.core.updateOrderStatus(this.order.id, status).subscribe({
            next: () => {
                this.updatingStatus = false;
                this.order.order_status = status;
                this.order.orderStatus = status;
                this.statusError = false;
                this.statusMessage = 'Status updated to ' + status;
                setTimeout(() => this.statusMessage = '', 3000);
            },
            error: (err: any) => {
                this.updatingStatus = false;
                this.statusError = true;
                this.statusMessage = err?.error?.message || 'Could not update status';
            }
        });
    }

    printInvoice() {
        alert('Generating PDF Invoice: INV-' + this.order.id + '-' + Math.floor(Math.random() * 9000));
    }
}
