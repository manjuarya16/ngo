# Fix Pagination Stats (Donors, Donations, Projects, Assets)

The stats for Donors, Donations, Projects, and Assets are currently being calculated on the frontend using only the data present on the current paginated page. This results in the stats changing unexpectedly when you navigate between pages, and not reflecting the true totals of the database.

## Proposed Changes

We will refactor the system to calculate the stats on the backend side across the entire filtered dataset, and pass these global stats down to the frontend.

### 1. Database (Stored Procedures)
To comply with the rule of "no raw SQL queries", I will create four new PostgreSQL functions in a migration script (`stats_functions.sql`):
- `get_donors_stats(search, type, category, status)`
- `get_donations_stats(search, donor, type, status)`
- `get_projects_stats(search, status, type)`
- `get_assets_stats(search, category, status)`

These functions will aggregate the requested stats globally (respecting the current filters) and return a unified row containing counts like `total_count`, `active_donors`, `csr_donors`, `total_funds`, etc.

### 2. Backend Services
I will update the corresponding `Paginated` endpoints to call these new `_stats` functions:
- `donationService.getDonorsPaginated`
- `donationService.getDonationsPaginated`
- `projectManagementService.getProjectsPaginated`
- `assetService.getAssetsPaginated`

The backend will then append a `stats` object to the JSON response (e.g., `{ success: true, data: [...], total: 13, stats: { ... } }`).

### 3. Frontend React Pages
I will update the custom hooks (`useDonorsHandlers`, `useDonationsHandlers`, `useProjectsHandlers`, `useAssetHandlers`) to extract this `stats` object from the API response.
I will then update the React components (e.g. `Donor/index.tsx`, `Donations/index.tsx`, `AssetManagement/index.tsx`) to display the values from `stats` instead of manually counting the array length.

## Verification Plan
1. Navigate to the Donors, Donations, Projects, and Asset Management pages.
2. Verify that the stat cards at the top of the page show accurate numbers reflecting the total database state (e.g. 13 Total Donors, 10 Active Donors).
3. Change pagination to Page 2. Verify that the stat cards **do not change** and remain stable.
4. Apply a filter (e.g. search for a name). Verify that the stats update to reflect the newly filtered subset accurately.
