# Offerings Management Feature

This document outlines the **Offerings Management** feature of the application, which allows for the creation, tracking, and management of financial collections (offerings) from residences.

## Overview

The "Offerings" feature is designed to handle community-wide collections such as festival contributions, maintenance funds, or specific event levies. It allows administrators to undefined "Offerings" with a set amount per residence and tracks payments made by each residence against these offerings.

## Data Model

The feature relies on two main database tables (defined in `supabase/migrations`):

### 1. `offerings`
Stores the metadata for a collection event.
- **id**: UUID (Primary Key)
- **title**: Name of the offering (e.g., "Eid Collection 2025")
- **description**: Optional details.
- **amount**: The expected contribution amount per residence.
- **due_date**: The deadline for payments.
- **status**: `active`, `completed`, or `cancelled`.

### 2. `offering_contributions`
Tracks individual contributions/pledges from residence members.
- **id**: UUID (Primary Key)
- **offering_id**: Reference to the Offering.
- **member_id**: Reference to the Residence Member pledging/paying.
- **amount_offered**: The amount pledged.
- **amount_paid**: The actual amount paid.
- **status**: `offered`, `partial`, `paid`.
- **is_admin_entry**: Boolean, true if entered by an admin.
- **payment_date**: When the payment was made.
- **notes**: Optional remarks.

## Features & Functionality

### 1. List Offerings
- Displays a list of all active and past offerings.
- **Search**: Filter offerings by title or description.
- **Status Indicators**:
  - `Active`: Collection is ongoing.
  - `Overdue`: Active but past the due date.
  - `Completed`: Marked as close.
- **Progress Bars**: Visual indicator of total collected vs. potential total (based on `amount * total_active_residences`).

### 2. Create / Edit Offering
- **Create**: Admins can create a new offering by specifying:
  - Title
  - Description
  - Amount per unit
  - Due Date
- **Edit**: Existing offerings can be modified.
- **Delete**: Offerings can be deleted (cascades to delete associated payments).

### 3. Offering Details & Tracking
- Calculating totals:
  - **Total Expected**: `Offering Amount` × `Total Active Residences`
  - **Total Collected**: Sum of all `offering_contributions` for this offering.
  - **Pending**: `Total Expected` - `Total Collected`.
- **Payment tracking**: (Implemented in detail view) allows marking specific residences as paid.

### 4. Admin vs. User View
- **Admins**: Can create, edit, and delete offerings. Can view full payment details.
- **Residences (Users)**: (Presumably) see list of offerings and their own payment status (Access Control functionality visible in code via `profile?.user_role !== 'residence'`).

## UI Components
- **Offering Card**: Displays key stats (Amount/Unit, Due Date) and a progress bar.
- **Modal Forms**: Used for creating and editing offerings to maintain context.
- **Floating Action Button (FAB)**: For quick access to create new offerings (admin only).

## Future Enhancements (Potential)
- **Payment Reminders**: Automated notifications for residences who haven't paid near due date.
- **Receipts**: Generating digital receipts for payments.
- **Partial Payments**: Better handling if a residence pays in installments.
- **History/Reports**: Exportable reports for total collections.
