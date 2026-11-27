import React, { useState, useEffect } from 'react';
import { Task, Contact } from '../types';
import { useTasks } from '../hooks/useTasks';
import { useContacts } from '../hooks/useContacts';
import { 
  XIcon, 
  CheckIcon, 
  CalendarIcon, 
  UserIcon, 
  InfoIcon, 
  AlertCircleIcon,
  TrashIcon
} from './icons';
import { NeumorphicButton } from './NeumorphicButton';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task?: Task; // If provided, we are editing
  initialContactId?: number; // If provided, we are creating for this contact
}

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, task, initialContactId }) => {
  const { addTask, updateTask, deleteTask } = useTasks();
  const { contacts } = useContacts();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [contactId, setContactId] = useState<number | undefined>(initialContactId);
  const [status, setStatus] = useState<'pending' | 'completed'>('pending');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setPriority(task.priority);
      setContactId(task.contactId);
      setStatus(task.status);
    } else {
      setTitle('');
      setDescription('');
      setDueDate(new Date().toISOString().split('T')[0]);
      setPriority('medium');
      setContactId(initialContactId);
      setStatus('pending');
    }
  }, [task, initialContactId, isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!title.trim()) return;

    const taskData = {
      title,
      description,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      priority,
      contactId,
      status,
    };

    if (task) {
      await updateTask(task.id!, taskData);
    } else {
      await addTask(taskData as Omit<Task, 'id' | 'createdAt' | 'updatedAt'>);
    }
    onClose();
  };

  const handleDelete = async () => {
    if (task && task.id && window.confirm('Are you sure you want to delete this task?')) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const selectedContact = contactId ? contacts.find(c => c.id === contactId) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#f0f0f0] w-full max-w-md rounded-3xl p-8 shadow-[20px_20px_60px_#bebebe,-20px_-20px_60px_#ffffff] relative animate-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-gray-200 transition-colors"
        >
          <XIcon size={20} className="text-gray-500" />
        </button>

        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          {task ? 'Edit Task' : 'New Task'}
          {!task && <span className="text-blue-500 bg-blue-50 text-xs px-2 py-1 rounded-full font-medium">Drafting</span>}
        </h2>

        <div className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2 ml-1">Task Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="w-full bg-[#f0f0f0] rounded-xl px-4 py-3 shadow-[inset_4px_4px_8px_#bebebe,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-gray-700 transition-all"
              autoFocus
            />
          </div>

          {/* Contact Selector (Read-only if initialContactId is set) */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2 ml-1">Related Contact</label>
            <div className="flex items-center gap-3 p-3 bg-[#f0f0f0] rounded-xl shadow-[inset_2px_2px_5px_#bebebe,inset_-2px_-2px_5px_#ffffff]">
              <UserIcon size={18} className="text-gray-400" />
              {selectedContact ? (
                <span className="text-gray-700 font-medium">{selectedContact.firstName} {selectedContact.lastName}</span>
              ) : (
                <select 
                  value={contactId || ''} 
                  onChange={(e) => setContactId(Number(e.target.value) || undefined)}
                  className="bg-transparent w-full focus:outline-none text-gray-500 text-sm cursor-pointer"
                >
                  <option value="">Select a contact (optional)</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2 ml-1">Due Date</label>
              <div className="flex items-center gap-2 px-4 py-3 bg-[#f0f0f0] rounded-xl shadow-[inset_4px_4px_8px_#bebebe,inset_-4px_-4px_8px_#ffffff]">
                <CalendarIcon size={16} className="text-blue-500" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="bg-transparent w-full focus:outline-none text-gray-700 text-sm"
                />
              </div>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2 ml-1">Priority</label>
              <div className="flex items-center gap-2 px-4 py-3 bg-[#f0f0f0] rounded-xl shadow-[inset_4px_4px_8px_#bebebe,inset_-4px_-4px_8px_#ffffff]">
                {priority === 'high' ? <AlertCircleIcon size={16} className="text-red-500" /> : <InfoIcon size={16} className="text-blue-500" />}
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="bg-transparent w-full focus:outline-none text-gray-700 text-sm cursor-pointer"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2 ml-1">Notes / Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add more details..."
              rows={3}
              className="w-full bg-[#f0f0f0] rounded-xl px-4 py-3 shadow-[inset_4px_4px_8px_#bebebe,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-gray-700 transition-all resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            {task && (
              <NeumorphicButton 
                onClick={handleDelete}
                className="flex-1 !bg-red-50 hover:!bg-red-100 !text-red-600"
              >
                <div className="flex items-center justify-center gap-2">
                  <TrashIcon size={18} />
                  <span>Delete</span>
                </div>
              </NeumorphicButton>
            )}
            <NeumorphicButton 
              onClick={handleSave}
              disabled={!title.trim()}
              className="flex-[2] !bg-blue-600 hover:!bg-blue-700 !text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-center justify-center gap-2">
                <CheckIcon size={18} />
                <span>{task ? 'Update Task' : 'Create Task'}</span>
              </div>
            </NeumorphicButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
