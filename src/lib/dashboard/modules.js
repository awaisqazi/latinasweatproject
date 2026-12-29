// Single registry of dashboard modules. Keys must match the
// profile_modules.module check constraint in Supabase.

export const MODULES = [
  {
    key: "marketing",
    label: "Marketing",
    description: "Marketing projects, kanban, and publishing calendar.",
  },
  {
    key: "board_projects",
    label: "Board Projects",
    description: "Administrative project tracker with tasks and due dates.",
  },
  {
    key: "volunteers",
    label: "Volunteers",
    description: "Shift schedule, check-ins, and volunteer opportunities.",
  },
  {
    key: "subs",
    label: "Sub Requests",
    description: "Class substitute requests and approvals, and the instructor superlatives results.",
  },
  {
    key: "events",
    label: "Events",
    description: "Public event listings on latinasweatproject.com.",
  },
  {
    key: "elections",
    label: "Elections",
    description: "Board election tallies and voting controls.",
  },
  {
    key: "gala",
    label: "Gala",
    description: "Gala guests, paddles, and donation tracking.",
  },
  {
    key: "spaces",
    label: "Studio Spaces",
    description: "Class schedule planning, space bookings, and utilization insights.",
  },
  {
    key: "fundraising",
    label: "Fundraising",
    description: "Donation history, donor relationships, and the grant/major-donor pipeline.",
  },
  {
    key: "inventory",
    label: "Inventory",
    description: "Studio supply levels, end-of-shift logs, and consumption trends.",
  },
  {
    key: "time_clock",
    label: "Time Clock",
    description: "Studio check-ins, timesheets, and kiosk messages.",
  },
  {
    key: "instructor_portal",
    label: "Instructor Portal",
    description: "Edit the weekly note, dates, and FAQ answers on the instructor portal. Lets the person read the whole portal.",
  },
  {
    key: "studio_ops",
    label: "Shift Checklists",
    description: "Assign shift tasks to coordinators, and read their checklists and the notes they leave for staff.",
  },
];

export const MODULE_KEYS = MODULES.map((module) => module.key);

export function getModuleLabel(key) {
  return MODULES.find((module) => module.key === key)?.label || key;
}
