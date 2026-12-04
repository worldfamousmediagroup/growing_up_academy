-- Approved palette (2026-12-04): baby blue, white and sunshine yellow.
-- Program accent colors that used the old royal purple or midnight navy move
-- to logo blues. Badge and character colors are left exactly as they were.
update public.programs set accent_color = '#1F8FE5' where upper(accent_color) = '#5B2A86';
update public.programs set accent_color = '#0B3A7E' where upper(accent_color) = '#1F2A4D';
