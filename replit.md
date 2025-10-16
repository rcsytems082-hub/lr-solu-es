# Sistema de Indicações - LR Soluções Elétricas

## Overview
This project is a multi-tenant SaaS platform designed to manage professional referral systems. Initially developed for LR Soluções Elétricas, it supports multiple clients with different subscription plans (Basic/PRO), offering a centralized Master Panel and isolated systems for each tenant. The platform automates lead capture, referral submission via WhatsApp and email, and includes features like file uploads, geolocation, and UTM parameter tracking. The business vision is to provide a robust, scalable solution for efficient referral program management, with future potential for advanced analytics and payment integrations.

## User Preferences
- Interface em Português (PT-BR)
- Design inspirado em landing pages modernas
- Foco em usabilidade mobile
- Cores vibrantes da marca LR Soluções Elétricas

## System Architecture
The platform utilizes a multi-tenant architecture to manage multiple clients with isolated systems from a single codebase.

### UI/UX Decisions
- **Color Schemes**: `--laranja: #F47B20`, `--preto: #000000`, `--amarelo: #FFD700` for LR Soluções Elétricas; `#1e5a8e` (blue), `#ff5757` (red), `#d4af37` (gold) for RC System branding.
- **Visual Characteristics**: Orange-to-yellow gradient backgrounds, centered logos, white cards with shadows, smooth entry animations (fadeIn, fadeInUp, fadeInDown), hover effects, animated success modals, and 100% responsive design (mobile-first).
- **Typography**: Poppins font (Google Fonts) with weights 300-700.

### Technical Implementations
- **Backend**: Node.js with Express, featuring `server-multi.js` for multi-tenant server management and `middleware/tenantMiddleware.js` for plan and feature verification.
- **Status Verification**: Both GET and POST requests are protected by account status verification, blocking access or submissions for inactive accounts.
- **Real-Time Blocking**: A system that automatically checks account status every 3 seconds, instantly redirecting blocked users to a dedicated page and preventing any further actions.
- **Database**: LowDB for JSON data storage, with `tenants.json` for client data and `data/indicacoes.json` for referral data (isolated per tenant).
- **File Uploads**: Multer handles uploads, organizing files by referral ID and tenant (`/uploads/<id_indicacao>/`).
- **Unique IDs**: Nanoid generates unique identifiers.
- **Email System**: Nodemailer sends automated HTML emails for referral confirmations and status updates, featuring professional, branded, and responsive templates.
- **Frontend**: Built with HTML5, CSS3, and Vanilla JavaScript for a modern, responsive interface.
- **Form Features**: Captures referrer and client data, includes robust validations, automatic input masks, geolocation, and UTM parameter tracking.

### Feature Specifications
- **Referral Submission**: Supports submission via formatted WhatsApp messages and/or email.
- **File Uploads**: Allows categorization of up to six photo types (roof, main entrance, house facade, electrical panel, energy meter, installation area) and energy bill uploads (image/PDF), with a 10MB per-file limit.
- **Admin Panel (`/admin`)**: Provides real-time statistics, referral listings, categorized photo viewing, filters, and quick actions (WhatsApp, Google Maps links).
- **Master Developer Admin Panel (`/dev-admin`)**: Features an authenticated dashboard with overall statistics, client management (add, activate/deactivate, block, change plan), billing management (instant billing with "Cobrar Agora"), and a comprehensive logs system tracking client actions and payments.
- **Subscription Plans**:
    - **Basic**: Includes referral form, WhatsApp/email sending, categorized photo upload, admin panel, billing system.
    - **PRO (Future)**: Will add Excel/CSV export, advanced statistics, API access, unlimited referrals, and custom domains.
- **Automated Billing System**: Configurable due dates, monthly values, automatic service blocking upon expiration, and payment page integration.
- **Automated Payment System**: Integrated with Mercado Pago for PIX payments, including QR code generation, webhook processing for payment notifications, and automatic client unblocking/subscription extension upon payment confirmation. Features a dedicated, secure payment page (`/pagamento.html`) and a blocked page (`/blocked.html`) that redirects to the payment portal.

### System Design Choices
- **Multi-Tenant System**: A centralized platform managing multiple clients with isolated data and configurations.
- **URL Structure**: Tenant-specific URLs for forms and admin panels using query parameters (e.g., `/?tenant=SLUG_CLIENTE`).
- **Middleware**: Used for verifying account status, expiration dates, and plan-specific features.
- **Multi-Environment Deployment**: System configured for flexible deployment across Replit, Hostinger, Docker, Ubuntu Server, and local environments, using `.env` for configuration and `Dockerfile`/`docker-compose.yml` for containerization.

## External Dependencies
- **Node.js**: Backend runtime environment.
- **Express**: Web framework.
- **LowDB**: Lightweight JSON database.
- **Multer**: Middleware for handling `multipart/form-data`.
- **Nanoid**: Unique string ID generator.
- **Nodemailer**: Email sending module.
- **Google Fonts**: For typography (Poppins).
- **Geolocation API**: For capturing user location.
- **WhatsApp API**: For direct message integration.
- **Mercado Pago**: Payment gateway for PIX processing.

## Deployment Information
### Current Environment
- **Platform**: Replit Reserved VM
- **Domain**: indicacoeslr.com
- **Status**: Production-ready

### VPS Migration (Hostinger Ubuntu 22.04)
The system is prepared for deployment on VPS with:
- **Automated Installation**: `install-vps.sh` script for one-command setup
- **Complete Documentation**: Step-by-step guide in `DEPLOY-VPS-HOSTINGER.md`
- **Process Manager**: PM2 for production server management
- **Reverse Proxy**: Nginx configuration included
- **SSL/HTTPS**: Certbot (Let's Encrypt) setup guide
- **Environment Config**: `.env.example` template for all environments

### Deployment Guides
- **VPS Quick Start**: `README-VPS.md` - Fast installation guide
- **VPS Complete Guide**: `DEPLOY-VPS-HOSTINGER.md` - Detailed Ubuntu deployment
- **Multi-Environment**: `DEPLOYMENT.md` - Replit, Docker, Ubuntu, Hostinger cPanel
- **Documentation Index**: `docs/INDICE-DOCUMENTACAO.md` - All docs organized

### Production Requirements
- Node.js 18+
- PM2 (process manager)
- Nginx (reverse proxy)
- SSL certificate (Let's Encrypt)
- Firewall configured (UFW)
- Environment variables configured (.env)

## Future Projects
### Service Management System (Separate App)
- **Budget**: R$ 21,000 development + R$ 350/month maintenance
- **Documentation**: Complete proposals and presentations in `docs/cliente/`
- **Status**: Planning complete, ready for development in separate repository
- **Infrastructure**: Will be hosted on same Hostinger VPS (2 vCPU, 8GB RAM)