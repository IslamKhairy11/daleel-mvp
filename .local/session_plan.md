# Objective
Fix 4 issues: (1) PDF download failure + missing badge on candidate results, (2) CSV reading not working, (3) team member isolation so invitees don't affect inviter's data, (4) add delete button for candidates.

# Tasks

### T001: Fix PDF Download + Add Badge to Candidate Results
- **Blocked By**: []
- **Details**:
  - Debug PDF generation endpoint - check for errors in career report generation or PDF creation
  - The PDF download calls `/api/assessment/candidate/{id}/career-report/pdf` which needs a career report to exist first. If 404, it tries to generate one first. The issue may be proxy timeout or error in report generation.
  - Add a badge/verification badge display on the candidate-results.tsx page showing the candidate's badge level, confidence band after self-assessment completion
  - After assessment completion, save a self-assessment record so the badge can be displayed and shared
  - Files: client/src/pages/candidate-results.tsx, backend/routes/assessment_routes.py, backend/services/pdf_service.py

### T002: Fix CSV Reading
- **Blocked By**: []
- **Details**:
  - Two CSV paths: (a) file upload via bulk-upload endpoint uses csv.DictReader, (b) text paste parsing splits by comma on frontend
  - Issue could be: CSV column headers not matching (name/email case), delimiter issues, encoding issues
  - The text-paste path splits by comma which doesn't handle quoted fields
  - Fix both paths to be more robust: handle various delimiters, headers, encoding
  - Files: backend/routes/campaign_routes.py, client/src/pages/campaign-detail.tsx

### T003: Team Member Data Isolation
- **Blocked By**: []
- **Details**:
  - When a user accepts a team invite, their organization_id is updated to match the inviter's org
  - This means all their previous data (candidates, jobs, campaigns) is now mixed with the new org's data
  - Problem: the invitee's old org data pollutes the new org, AND the invitee loses access to their own separate account
  - Fix: Store the user's "own" organization separately. When joining a team, DON'T merge orgs - instead track team membership. Restrict invitees to only the permissions/jobs they were granted access to.
  - Alternative simpler fix: When joining, create a fresh user account for the team (keeping old one separate), OR clear the user's old org data before joining
  - Simplest correct fix: The real issue is that modifications by the invitee (creating jobs, candidates, campaigns) should be scoped by their role permissions. Section_head and viewer roles should NOT be able to create new entities - only admin and hiring_manager. Enforce this in the frontend and backend.
  - Files: backend/routes/team_routes.py, backend/routes/job_routes.py, backend/routes/campaign_routes.py, backend/routes/candidate_routes.py

### T004: Add Delete Button for Candidates
- **Blocked By**: []
- **Details**:
  - Add a DELETE endpoint for candidates
  - Add delete button in employer campaign-detail.tsx and campaign-detail.tsx candidate lists
  - Include confirmation dialog before deletion
  - Files: backend/routes/candidate_routes.py, client/src/pages/employer/campaign-detail.tsx, client/src/pages/campaign-detail.tsx
