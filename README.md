# Sudigali — 5-Step Custom Calendar Studio

Standalone Next.js 14 application dedicated to the **5-Step Desk Calendar Builder (`8×6` and `8×4` inches)**, hosted at **[https://sudigali.sriddha.com](https://sudigali.sriddha.com)** on port **`5094`**.

## Key Features
- **5-Step Customer Builder**:
  1. Plain Base Design selection (no preview)
  2. Size selection (`8×6 inches` or `8×4 inches`)
  3. Size-filtered Calendar Template selection (*live preview starts here*)
  4. Photo Frame Shape cutout selection (8 shapes)
  5. Customer photo upload (zoom/pan), optional text, quantity, Store Pickup vs Home Delivery (+ address), PhonePe/GPay UPI screenshot upload, and 300-DPI PNG generation (`2400×1800` / `2400×1200`)
- **4 Role Panels**:
  - **Super Admin (`superadmin`)**: Full user management across all roles (`superadmin`, `admin`, `employee`, `customer`), plus all assets, orders, UPI & Google Drive settings.
  - **Admin (`admin`)**: Sees and manages **only** `employee` and `customer` users (never sees `admin` or `superadmin`), manages assets, settings, UPI verification, and orders.
  - **Employee (`employee`)**: Bulk uploads Base Designs & Calendar Templates, manages production queue, inspects UPI proofs, and accesses Drive/print files.
  - **Customer (`customer`)**: 5-Step Calendar Studio & My Orders tracking.
- **Continue with Google + Mandatory First-Time Phone Gate**: All users can sign in with Google; first-time Google logins must add a mobile number before entering their role's dashboard.
- **Bulk Uploader**: Select multiple base designs or `8×6` / `8×4` calendar templates in one batch.
- **Google Drive Print Storage**: Automatically creates per-order folders in Google Drive storing both the customer's **raw photo** and the **300-DPI ready-to-print sheet**.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full VPS, Nginx, Google OAuth, and Google Drive setup instructions.
