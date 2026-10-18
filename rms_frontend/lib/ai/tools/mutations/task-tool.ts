/**
 * Task & Store Notes Management Tool
 * Allows the AI agent to create, list, and assign store operational tasks and sticky notes.
 */

export interface CreateTaskParams {
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high';
  due_date?: string;
  assigned_to?: string;
  category?: string;
}

export interface CreateNoteParams {
  title: string;
  content: string;
  category?: string;
  pinned?: boolean;
}

// In-memory persistent storage for server/session runtime with localStorage sync on client
let STORE_TASKS: any[] = [
  {
    id: "task-1",
    title: "Restock summer collection",
    description: "Order new inventory for the summer collection from our main supplier",
    assignedTo: "Sarah Williams",
    createdBy: "Torongo Agent",
    createdAt: new Date().toISOString(),
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "high",
    status: "in-progress",
    category: "inventory",
  },
  {
    id: "task-2",
    title: "Verify Counter Cash Ledger",
    description: "Reconcile cash drawer against recorded POS sales for banani branch",
    assignedTo: "Branch Manager",
    createdBy: "Torongo Agent",
    createdAt: new Date().toISOString(),
    dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "medium",
    status: "pending",
    category: "finances",
  }
];

let STORE_NOTES: any[] = [
  {
    id: "note-1",
    title: "Steadfast Courier COD Schedule",
    content: "Courier remittance arrives every Tuesday and Thursday afternoon.",
    createdBy: "Torongo Agent",
    createdAt: new Date().toISOString(),
    category: "logistics",
    pinned: true,
  }
];

export async function tool_create_task(
  params: CreateTaskParams,
  _authToken?: string
): Promise<{ success: boolean; message: string; task?: any; ui_action?: any }> {
  const {
    title,
    description = '',
    priority = 'medium',
    due_date,
    assigned_to = 'Unassigned',
    category = 'general',
  } = params;

  if (!title || title.trim().length === 0) {
    return { success: false, message: 'Task title is required.' };
  }

  const newTask = {
    id: `task-${Date.now().toString(36)}`,
    title: title.trim(),
    description: description.trim(),
    priority: priority.toLowerCase(),
    status: 'pending',
    dueDate: due_date || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    assignedTo: assigned_to.trim(),
    createdBy: 'AI Copilot',
    createdAt: new Date().toISOString(),
    category: category.toLowerCase(),
  };

  STORE_TASKS.unshift(newTask);

  return {
    success: true,
    message: `📋 **Task Created Successfully!**\n\n- **Title:** ${newTask.title}\n- **Priority:** ${newTask.priority.toUpperCase()}\n- **Assigned To:** ${newTask.assignedTo}\n- **Due Date:** ${new Date(newTask.dueDate).toLocaleDateString()}\n- **Status:** Pending`,
    task: newTask,
    ui_action: {
      type: 'TASK_CARD',
      payload: newTask,
    },
  };
}

export async function tool_list_tasks(
  params?: { status?: string; priority?: string },
  _authToken?: string
): Promise<{ success: boolean; message: string; count: number; tasks: any[] }> {
  let filtered = [...STORE_TASKS];

  if (params?.status) {
    filtered = filtered.filter((t) => t.status.toLowerCase() === params.status!.toLowerCase());
  }

  if (params?.priority) {
    filtered = filtered.filter((t) => t.priority.toLowerCase() === params.priority!.toLowerCase());
  }

  if (filtered.length === 0) {
    return {
      success: true,
      message: 'No tasks matching the criteria found.',
      count: 0,
      tasks: [],
    };
  }

  let md = `📋 **Current Staff Tasks (${filtered.length}):**\n\n`;
  md += `| Title | Priority | Assignee | Status | Due Date |\n`;
  md += `| :--- | :--- | :--- | :--- | :--- |\n`;
  filtered.forEach((t) => {
    const priorityEmoji = t.priority === 'high' ? '🔴 High' : t.priority === 'medium' ? '🟡 Medium' : '🟢 Low';
    const statusEmoji = t.status === 'completed' ? '✅ Completed' : t.status === 'in-progress' ? '⏳ In Progress' : '🕒 Pending';
    md += `| **${t.title}** | ${priorityEmoji} | ${t.assignedTo || 'Unassigned'} | ${statusEmoji} | ${new Date(t.dueDate).toLocaleDateString()} |\n`;
  });

  return {
    success: true,
    message: md,
    count: filtered.length,
    tasks: filtered,
  };
}

export async function tool_create_note(
  params: CreateNoteParams,
  _authToken?: string
): Promise<{ success: boolean; message: string; note?: any }> {
  const { title, content, category = 'general', pinned = false } = params;

  if (!title || !content) {
    return { success: false, message: 'Both title and content are required to create a note.' };
  }

  const newNote = {
    id: `note-${Date.now().toString(36)}`,
    title: title.trim(),
    content: content.trim(),
    category: category.toLowerCase(),
    pinned: Boolean(pinned),
    createdBy: 'AI Copilot',
    createdAt: new Date().toISOString(),
  };

  STORE_NOTES.unshift(newNote);

  return {
    success: true,
    message: `📌 **Note Saved!**\n\n**${newNote.title}**\n${newNote.content}\n\n*Category: ${newNote.category} | Pinned: ${newNote.pinned ? 'Yes' : 'No'}*`,
    note: newNote,
  };
}

export async function tool_list_notes(
  _authToken?: string
): Promise<{ success: boolean; message: string; notes: any[] }> {
  if (STORE_NOTES.length === 0) {
    return { success: true, message: 'No store notes found.', notes: [] };
  }

  let md = `📌 **Store Notes & Reminders (${STORE_NOTES.length}):**\n\n`;
  STORE_NOTES.forEach((n, idx) => {
    md += `${idx + 1}. **${n.title}** ${n.pinned ? '📌' : ''}\n   ${n.content}\n\n`;
  });

  return {
    success: true,
    message: md,
    notes: STORE_NOTES,
  };
}
