# Sudigali — VPS Deployment & Integration Guide

## Production Environment Details
- **Live Domain**: [https://sudigali.sriddha.com](https://sudigali.sriddha.com)
- **VPS Host**: `srv875579` (`147.93.107.21`)
- **Application Port**: `5094` (TCP `5094` opened in Hostinger Firewall)
- **PM2 Process Name**: `sudigali`
- **GitHub Repository**: `https://github.com/doraswamyraju/sudigali.git` (`main` branch)
- **Recommended VPS Directory**: `/var/www/sudigali`

---

## 1. First-Time VPS Setup

SSH into your VPS (`root@srv875579:~#`) and run:

```bash
cd /var/www
git clone https://github.com/doraswamyraju/sudigali.git
cd /var/www/sudigali
npm install
```

### Create `.env` on VPS
```bash
nano /var/www/sudigali/.env
```
Paste and fill in your credentials:
```env
PORT=5094

# Google Sign-In ("Continue with Google")
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret

# Google Drive Storage (Service Account)
GOOGLE_DRIVE_FOLDER_ID=your-target-drive-folder-id
GOOGLE_DRIVE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_DRIVE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Default Super Admin email (automatically gets superadmin role on Google login)
SUPERADMIN_EMAIL=rajugariventures@gmail.com
```
Save with `Ctrl + O`, `Enter`, then `Ctrl + X`.

### Build & Start with PM2
```bash
cd /var/www/sudigali
npm run build
pm2 start npm --name "sudigali" -- start
pm2 save
```

---

## 2. Nginx Reverse Proxy + SSL (`sudigali.sriddha.com`)

Create Nginx config:
```bash
nano /etc/nginx/sites-available/sudigali.sriddha.com
```
Add:
```nginx
server {
    server_name sudigali.sriddha.com;

    # Allow large bulk uploads and 300-DPI print PNGs
    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:5094;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Enable site & issue SSL certificate:
```bash
ln -s /etc/nginx/sites-available/sudigali.sriddha.com /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d sudigali.sriddha.com
```

---

## 3. Google Cloud Setup (Google Login + Google Drive)

### A. Enable "Continue with Google"
1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create (or edit) an **OAuth 2.0 Client ID** (`Web application`).
3. Add to **Authorized JavaScript origins**:
   - `https://sudigali.sriddha.com`
   - `http://localhost:5094` (for local testing)
4. Copy the Client ID into both `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` in `.env`.

### B. Enable Google Drive Sync (Raw Photos + Ready-to-Print Sheets)
1. In Google Cloud Console, enable the **Google Drive API**.
2. Create a **Service Account** (`IAM & Admin → Service Accounts`) and create a JSON key.
3. From the JSON key file, copy `client_email` into `GOOGLE_DRIVE_CLIENT_EMAIL` and `private_key` into `GOOGLE_DRIVE_PRIVATE_KEY` (keep `\n` escaped inside quotes).
4. In Google Drive, create a folder (e.g., `Sudigali Print Orders`), click **Share**, and give the Service Account email **Editor** permission.
5. Copy the folder's ID from its URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`) into `GOOGLE_DRIVE_FOLDER_ID` in `.env` (or inside **Bulk Assets & Drive → Drive & Store UPI** in Admin panel).

---

## 4. One-Click Update Command (Future Updates)

```bash
cd /var/www/sudigali && git pull origin main && npm run build && pm2 restart sudigali --update-env
```

---

## 5. Preserved Data & Backups
The following folders are excluded from Git (`.gitignore`) so updates never overwrite live data:
- `/var/www/sudigali/database/` (`users.json`, `base_designs.json`, `calendar_templates.json`, `orders.json`, `settings.json`)
- `/var/www/sudigali/public/uploads/` (uploaded artwork, customer photos, UPI screenshots, and 300-DPI print sheets)

---

## 6. Common Troubleshooting
- **Unstyled page after update**: Run `pm2 restart sudigali --update-env` and hard-refresh browser (`Ctrl + Shift + R`).
- **413 Request Entity Too Large during bulk upload**: Ensure `client_max_body_size 50M;` is set inside the Nginx `server` block and run `systemctl reload nginx`.
- **Google Login button doesn't appear**: Verify `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is in `.env` and `https://sudigali.sriddha.com` is listed in Authorized JavaScript Origins in Google Cloud Console.
