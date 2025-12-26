# Bulk Collection Feature - Offering Detail Screen

## Overview
Added a comprehensive bulk collection feature to the offering detail screen that allows administrators to collect payments from multiple residences at once.

## New Features

### 1. **Bulk Collection Mode**
- Toggle bulk collection mode using the **Plus (+)** button in the header
- When active, the button turns indigo to indicate the mode is enabled
- Tap again to exit bulk collection mode

### 2. **Residence Selection**
- In bulk mode, each residence card displays a checkbox
- Tap any residence card to select/deselect it
- Selected cards are highlighted with an indigo border and light background
- Visual feedback shows which residences are selected

### 3. **Quick Actions Bar**
When bulk mode is active, a floating action bar appears at the bottom with:
- **Selection counter**: Shows how many residences are selected
- **Select All Unpaid**: Quickly select all residences that haven't paid the full amount
- **Clear**: Deselect all selected residences
- **Collect button**: Opens the bulk collection modal (only visible when residences are selected)

### 4. **Bulk Collection Modal**
- Enter payment details once for all selected residences:
  - Amount per residence
  - Payment date
  - Payment method (Cash/Bank/Online)
  - Optional notes
- Shows count of selected residences
- Processes all payments in one operation
- Automatically updates existing payments or creates new ones

## User Flow

1. **Enable Bulk Mode**: Tap the Plus (+) button in the header
2. **Select Residences**: Tap on residence cards to select them, or use "Select All Unpaid"
3. **Open Collection Modal**: Tap the "Collect" button in the action bar
4. **Enter Payment Details**: Fill in the payment information
5. **Submit**: Tap "Collect from X Residences" to process all payments
6. **Automatic Refresh**: The screen updates to show the new payment status

## Technical Implementation

### State Management
- `bulkCollectionMode`: Boolean to track if bulk mode is active
- `selectedResidences`: Set of residence IDs that are selected
- `bulkModalVisible`: Controls the bulk collection modal visibility

### Key Functions
- `toggleResidenceSelection()`: Add/remove a residence from selection
- `selectAllUnpaid()`: Select all residences with incomplete payments
- `clearSelection()`: Clear all selections
- `openBulkCollectionModal()`: Open the bulk payment modal
- `handleBulkCollection()`: Process payments for all selected residences

### Database Operations
- Checks for existing payments and updates them if found
- Creates new payment records for residences without existing payments
- Uses Supabase transactions to ensure data consistency

## Benefits

1. **Time Saving**: Collect from multiple residences without entering details repeatedly
2. **Efficiency**: Ideal for collecting regular offerings where amounts are the same
3. **Flexibility**: Can still edit individual payments using the existing single-payment flow
4. **User-Friendly**: Clear visual feedback and intuitive controls
5. **Error Prevention**: Validates input before processing bulk operations

## UI/UX Highlights

- **Visual Consistency**: Uses the existing design system and color scheme
- **Clear Feedback**: Selected state is obvious with indigo highlights
- **Responsive**: Action bar appears/disappears based on context
- **Accessible**: Large touch targets and clear labels
- **Non-Destructive**: Easy to cancel or change selections before submitting
