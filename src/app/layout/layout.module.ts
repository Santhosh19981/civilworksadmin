import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LayoutComponent } from './layout.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { HeaderComponent } from './header/header.component';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
    {
        path: '',
        component: LayoutComponent,
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            { path: 'dashboard', loadChildren: () => import('../dashboard/dashboard.module').then(m => m.DashboardModule), data: { permission: 'dashboard' } },
            { path: 'main-categories', loadChildren: () => import('../main-categories/main-categories.module').then(m => m.MainCategoriesModule), data: { permission: 'categories' } },
            { path: 'categories', loadChildren: () => import('../categories/categories.module').then(m => m.CategoriesModule), data: { permission: 'categories' } },
            { path: 'subcategories', redirectTo: 'categories/subcategories', pathMatch: 'full' },
            { path: 'units', loadChildren: () => import('../units/units.module').then(m => m.UnitsModule), data: { permission: 'products' } },
            { path: 'products', loadChildren: () => import('../products/products.module').then(m => m.ProductsModule), data: { permission: 'products' } },
            { path: 'vendors', loadChildren: () => import('../vendors/vendors.module').then(m => m.VendorsModule), data: { permission: 'helpers' } },
            { path: 'skills', loadChildren: () => import('../skills/skills.module').then(m => m.SkillsModule), data: { permission: 'categories' } },
            { path: 'advertisements', loadChildren: () => import('../advertisements/advertisements.module').then(m => m.AdvertisementsModule), data: { permission: 'categories' } },
            { path: 'banners', redirectTo: 'advertisements', pathMatch: 'full' },
            { path: 'rentals', loadChildren: () => import('../rentals/rentals.module').then(m => m.RentalsModule), data: { permission: 'rentals' } },
            { path: 'orders', loadChildren: () => import('../orders/orders.module').then(m => m.OrdersModule), data: { permission: 'orders' } },
            { path: 'payments', loadChildren: () => import('../payments/payments.module').then(m => m.PaymentsModule), data: { permission: 'payments' } },
            { path: 'customers', loadChildren: () => import('../customers/customers.module').then(m => m.CustomersModule), data: { permission: 'customers' } },
            { path: 'helpers', loadChildren: () => import('../helpers/helpers.module').then(m => m.HelpersModule), data: { permission: 'helpers' } },
            { path: 'members', loadChildren: () => import('../members/members.module').then(m => m.MembersModule), data: { permission: 'members' } },
            { path: 'reports', loadChildren: () => import('../reports/reports.module').then(m => m.ReportsModule), data: { permission: 'reports' } },
            { path: 'employees', loadChildren: () => import('../employees/employees.module').then(m => m.EmployeesModule), data: { permission: 'employees' } },
            { path: 'membership-pricing', loadChildren: () => import('../membership-pricing/membership-pricing.module').then(m => m.MembershipPricingModule), data: { permission: 'settings' } },
            { path: 'settings', loadChildren: () => import('../settings/settings.module').then(m => m.SettingsModule), data: { permission: 'settings' } },
            { path: 'profile', loadChildren: () => import('../profile/profile.module').then(m => m.ProfileModule) }
        ]
    }
];

@NgModule({
    declarations: [
        LayoutComponent,
        SidebarComponent,
        HeaderComponent
    ],
    imports: [
        CommonModule,
        FormsModule,
        RouterModule.forChild(routes)
    ]
})
export class LayoutModule { }

