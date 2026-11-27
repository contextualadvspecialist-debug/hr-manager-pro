import React, { useState, useMemo } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useContacts } from '../hooks/useContacts';
import { Task } from '../types';
import { NeumorphicButton } from './NeumorphicButton';
import { 
  EditIcon, 
  CheckCircleIcon, 
  CalendarIcon, 
  UserIcon, 
  PlusIcon,
  SearchIcon,
  FilterIcon,
  CheckIcon
} from './icons';
import TaskModal from './TaskModal';

const formatDate = (isoString: string | null | undefined): string => {
    if (!isoString) return 'No due date';
    try {
        const date = new Date(isoString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const diffTime = date.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return 'Overdue';
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        
        return date.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
        });
    } catch {
        return 'Invalid date';
    }
};

const TaskCard: React.FC<{
    task: Task;
    contactName?: string;
    onEdit: (task: Task) => void;
    onToggle: (taskId: number, currentStatus: 'pending' | 'completed') => void;
}> = ({ task, contactName, onEdit, onToggle }) => {
    const formattedDate = formatDate(task.dueDate);
    const isOverdue = formattedDate === 'Overdue';
    const isCompleted = task.status === 'completed';

    const priorityColors = {
        low: 'bg-blue-100 text-blue-600',
        medium: 'bg-yellow-100 text-yellow-600',
        high: 'bg-red-100 text-red-600'
    };

    return (
        <div className={`bg-[#f0f0f0] rounded-2xl shadow-[10px_10px_20px_#bebebe,-10px_-10px_20px_#ffffff] p-5 flex flex-col gap-3 transition-all duration-300 hover:scale-[1.02] ${isCompleted ? 'opacity-60 grayscale-[0.5]' : ''}`}>
            <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1">
                    <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full w-fit ${priorityColors[task.priority]}`}>
                        {task.priority}
                    </span>
                    <h4 className={`font-bold text-gray-800 text-lg leading-tight ${isCompleted ? 'line-through' : ''}`}>
                        {task.title}
                    </h4>
                </div>
                <span className={`px-2 py-1 text-[11px] font-bold rounded-lg whitespace-nowrap shadow-[inset_2px_2px_5px_#bebebe,inset_-2px_-2px_5px_#ffffff] ${isOverdue ? 'text-red-500' : 'text-blue-500'}`}>
                    {formattedDate}
                </span>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-gray-500">
                <UserIcon size={14} />
                <span className="truncate">{contactName || 'Unassigned'}</span>
            </div>

            {task.description && (
                <div className="flex-grow min-h-[40px] text-gray-600 text-sm mt-1">
                    <p className="line-clamp-2 italic">"{task.description}"</p>
                </div>
            )}

            <div className="flex justify-end items-center gap-3 pt-3 mt-auto border-t border-gray-200/50">
                <button 
                    onClick={() => onEdit(task)}
                    className="p-2 rounded-full hover:bg-gray-200 transition-colors text-gray-500"
                    title="Edit task"
                >
                    <EditIcon size={18} />
                </button>
                <button
                    onClick={() => onToggle(task.id!, task.status)}
                    className={`p-2 rounded-full transition-all ${isCompleted ? 'bg-green-100 text-green-600 shadow-inner' : 'hover:bg-green-50 text-gray-400 hover:text-green-500'}`}
                    title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                >
                    <CheckCircleIcon size={22} />
                </button>
            </div>
        </div>
    );
};

export const TasksPage: React.FC = () => {
    const { pendingTasks, completedTasks, toggleTaskStatus } = useTasks();
    const { contacts } = useContacts();
    const [searchQuery, setSearchQuery] = useState('');
    const [showCompleted, setShowCompleted] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | undefined>();

    const filteredTasks = useMemo(() => {
        const source = showCompleted ? completedTasks : pendingTasks;
        if (!searchQuery) return source;
        
        const q = searchQuery.toLowerCase();
        return source.filter(t => 
            t.title.toLowerCase().includes(q) || 
            t.description?.toLowerCase().includes(q)
        );
    }, [pendingTasks, completedTasks, showCompleted, searchQuery]);

    const handleEdit = (task: Task) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    const handleNewTask = () => {
        setEditingTask(undefined);
        setIsModalOpen(true);
    };

    return (
        <main className="flex-grow w-full overflow-y-auto custom-scrollbar p-8 bg-[#f0f0f0]">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                <div>
                    <h2 className="text-4xl font-black text-gray-800 tracking-tight">Tasks</h2>
                    <p className="text-gray-500 mt-1 font-medium">Manage your candidate follow-ups and actions</p>
                </div>
                
                <NeumorphicButton 
                    onClick={handleNewTask}
                    className="!bg-blue-600 !text-white !rounded-2xl !px-6 hover:scale-105 transition-transform"
                >
                    <div className="flex items-center gap-2 font-bold">
                        <PlusIcon size={20} />
                        <span>Add New Task</span>
                    </div>
                </NeumorphicButton>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <div className="flex-grow relative group">
                    <SearchIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input 
                        type="text"
                        placeholder="Search tasks..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#f0f0f0] rounded-2xl pl-12 pr-4 py-4 shadow-[inset_6px_6px_12px_#bebebe,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:ring-2 focus:ring-blue-500/10 text-gray-700 transition-all font-medium"
                    />
                </div>

                <div className="flex p-1.5 bg-[#f0f0f0] rounded-2xl shadow-[6px_6px_12px_#bebebe,-6px_-6px_12px_#ffffff] w-fit self-center">
                    <button 
                        onClick={() => setShowCompleted(false)}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${!showCompleted ? 'bg-white shadow-md text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Pending ({pendingTasks.length})
                    </button>
                    <button 
                        onClick={() => setShowCompleted(true)}
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${showCompleted ? 'bg-white shadow-md text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Completed ({completedTasks.length})
                    </button>
                </div>
            </div>

            {/* Task Grid */}
            {filteredTasks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {filteredTasks.map(task => {
                        const contact = contacts.find(c => c.id === task.contactId);
                        return (
                            <TaskCard
                                key={task.id}
                                task={task}
                                contactName={contact ? `${contact.firstName} ${contact.lastName}` : undefined}
                                onEdit={handleEdit}
                                onToggle={toggleTaskStatus}
                            />
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-[#f0f0f0] rounded-3xl shadow-[inset_10px_10px_20px_#bebebe,inset_-10px_-10px_20px_#ffffff]">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4 shadow-neumorphic">
                         <CheckIcon size={40} className="text-gray-300" />
                    </div>
                    <p className="text-xl font-bold text-gray-400">No {showCompleted ? 'completed' : 'active'} tasks found</p>
                    <p className="text-gray-400 mt-1">Try searching for something else or create a new task</p>
                </div>
            )}

            <TaskModal 
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingTask(undefined);
                }}
                task={editingTask}
            />
        </main>
    );
};