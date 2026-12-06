// Workload tickets, Rail inspections and incident forms share the 400ms zoom/fade.
export const popupMotionClassName = 'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-0 data-[state=open]:duration-400 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-0 data-[state=closed]:duration-400 data-[state=closed]:ease-in'

// The backdrop follows the fade timing without scaling the viewport.
export const popupOverlayMotionClassName = 'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-400 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-400 data-[state=closed]:ease-in'
