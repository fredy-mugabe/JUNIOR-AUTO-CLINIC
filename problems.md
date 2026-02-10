Problem: receptionist can accidentally create duplicate `client` or `vehicle` records, but the database has `UNIQUE` constraints and domain rules:
- **1 vehicle – 1 client**, **1 client – many vehicles**
- **1 vehicle – many jobs**
- We must keep existing DB constraints (no schema changes).

Chosen solution: **Approach 3 – live search + select‑or‑create + auto‑fill**, using all data already in the database.

### Quick overview of the new receptionist feature
- **Step 1 – Global live search for client and vehicle**
  - When receptionist starts typing (client name/phone/email or vehicle plate/VIN), the UI calls Supabase/API to **search all existing clients and vehicles in real time**.
  - Results show combined info (e.g. client name + phone + list of vehicles, and vehicles with their client).

- **Step 2 – Selecting an existing client**
  - If the receptionist selects an existing client from the search:
    - All client‑related fields in the form **auto‑fill** (name, phone, email, etc.).
    - The receptionist can:
      - **Select one of the client’s existing vehicles**, or
      - **Add a new vehicle** for this client.
    - Adding a new vehicle for this existing client respects the rule **1 client – many vehicles** and keeps **1 vehicle – 1 client**.

- **Step 3 – Selecting an existing vehicle**
  - If the receptionist selects an existing vehicle:
    - The form **locks the vehicle to its existing client** (because **1 vehicle – 1 client**).
    - Client fields auto‑fill from the linked client.
    - The receptionist can directly create a **new job** for this vehicle (respecting **1 vehicle – many jobs**).

- **Step 4 – Creating a brand new client + vehicle**
  - If no good matches are found in the live search:
    - The receptionist can create a **new client** and **new vehicle** in one flow.
    - Before saving, the system runs a quick check (search by vehicle plate/VIN and client phone/email) to ensure there is no existing record.

- **Step 5 – Backend safety**
  - The DB `UNIQUE` constraints and foreign keys remain unchanged.
  - If a race condition happens and an insert violates a `UNIQUE` constraint:
    - The API/Supabase error is caught.
    - A friendly message is shown (e.g. "This vehicle already exists. Please select it from search."), and the receptionist is redirected to use the existing record.