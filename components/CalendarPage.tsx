import React, { useState, useMemo } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useContacts } from '../hooks/useContacts';
import { Task } from '../types';
import { NeumorphicButton } from './NeumorphicButton';
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon, UserIcon } from './icons';
import { 
    format, 
    startOfMonth, 
    endOfMonth, 
    startOfWeek, 
    endOfWeek, 
    eachDayOfInterval, 
    addMonths, 
    subMonths, 
    isSameMonth, 
    isSameDay, 
    isBefore,
    startOfDay,
    parseISO
} from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import TaskModal from './TaskModal';

export const CalendarPage: React.FC = () => {
    const { allTasks, updateTask } = useTasks();
    const { contacts } = useContacts();
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedTask, setSelectedTask] = useState<Task | undefined>();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
    const today = startOfDay(new Date());

    const calendarDays = useMemo(() => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
        
        return eachDayOfInterval({ start: startDate, end: endDate });
    }, [currentMonth]);

    const tasksByDate = useMemo(() => {
        const map: Record<string, Task[]> = {};
        allTasks.forEach(t => {
            if (t.dueDate) {
                const dateStr = t.dueDate.split('T')[0];
                if (!map[dateStr]) map[dateStr] = [];
                map[dateStr].push(t);
            }
        });
        return map;
    }, [allTasks]);

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: number) => {
        e.dataTransfer.setData("taskId", taskId.toString());
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>, date: Date) => {
        e.preventDefault();
        const taskId = parseInt(e.dataTransfer.getData("taskId"), 10);
        const task = allTasks.find(t => t.id === taskId);
        
        if (task) {
            const newDateStr = format(date, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
            if (task.dueDate !== newDateStr) {
                 await updateTask(task.id!, { dueDate: newDateStr });
            }
        }
    };

    const handleEditTask = (task: Task) => {
        setSelectedTask(task);
        setIsModalOpen(true);
    };
    
    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    const monthTitle = format(currentMonth, 'LLLL yyyy', { locale: ru });
    const capitalizedTitle = monthTitle.charAt(0).toUpperCase() + monthTitle.slice(1);

    return (
        <div className="h-full flex flex-col p-6 overflow-hidden bg-[#f0f0f0]">
             {/* Header */}
             <div className="flex justify-between items-center mb-8 flex-shrink-0">
                 <div className="flex flex-col">
                     <h2 className="text-4xl font-black text-gray-800 tracking-tight">Calendar</h2>
                     <p className="text-gray-500 font-medium">Drag tasks to reschedule them</p>
                 </div>
                 
                 <div className="flex items-center gap-6 bg-[#f0f0f0] shadow-[inset_6px_6px_12px_#bebebe,inset_-6px_-6px_12px_#ffffff] rounded-2xl px-6 py-2">
                    <button onClick={prevMonth} className="p-2 rounded-full hover:bg-gray-200 transition-colors text-gray-600">
                        <ChevronLeftIcon size={20} />
                    </button>
                    <span className="text-lg font-bold text-gray-700 min-w-[150px] text-center select-none capitalize">
                        {capitalizedTitle}
                    </span>
                    <button onClick={nextMonth} className="p-2 rounded-full hover:bg-gray-200 transition-colors text-gray-600">
                        <ChevronRightIcon size={20} />
                    </button>
                 </div>
            </div>

            {/* Calendar Grid Container */}
            <div className="flex-grow flex flex-col min-h-0">
                <div className="grid grid-cols-7 gap-4 mb-3 flex-shrink-0">
                    {weekDays.map(day => (
                        <div key={day} className="text-center text-gray-400 font-bold text-xs uppercase tracking-widest">
                            {day}
                        </div>
                    ))}
                </div>

                <div className="flex-grow grid grid-cols-7 gap-4 overflow-y-auto custom-scrollbar pb-4 pr-1">
                    {calendarDays.map(day => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const dayTasks = tasksByDate[dateKey] || [];
                        const isCurrentMonth = isSameMonth(day, currentMonth);
                        const isToday = isSameDay(day, new Date());
                        const isPast = isBefore(day, today) && !isToday;

                        return (
                            <div
                                key={day.toString()}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, day)}
                                className={`
                                    flex flex-col min-h-[140px] rounded-3xl p-3 transition-all duration-300
                                    ${isCurrentMonth ? 'bg-[#f0f0f0] shadow-[6px_6px_12px_#bebebe,-6px_-6px_12px_#ffffff]' : 'opacity-30'}
                                    ${isToday ? 'ring-2 ring-blue-500 ring-offset-4 ring-offset-[#f0f0f0]' : ''}
                                `}
                            >
                                <div className="flex justify-between items-center mb-3">
                                    <span className={`text-sm font-black ${isToday ? 'text-blue-600' : 'text-gray-400'}`}>
                                        {format(day, 'd')}
                                    </span>
                                    {dayTasks.length > 0 && (
                                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-[10px] flex items-center justify-center font-bold">
                                            {dayTasks.length}
                                        </span>
                                    )}
                                </div>
                                
                                <div className="flex-grow flex flex-col gap-2 overflow-y-auto custom-scrollbar no-scrollbar">
                                    {dayTasks.map(task => {
                                        const contact = contacts.find(c => c.id === task.contactId);
                                        const isCompleted = task.status === 'completed';

                                        return (
                                            <div
                                                key={task.id}
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, task.id!)}
                                                onClick={() => handleEditTask(task)}
                                                className={`
                                                    p-2 rounded-xl cursor-grab active:cursor-grabbing text-[11px] leading-tight
                                                    shadow-[3px_3px_6px_#bebebe,-3px_-3px_6px_#ffffff] hover:scale-105 transition-transform
                                                    ${isCompleted ? 'bg-green-50 text-green-700 opacity-60' : isPast ? 'bg-red-50 text-red-700' : 'bg-white text-gray-700'}
                                                    border-l-4 ${task.priority === 'high' ? 'border-red-500' : task.priority === 'medium' ? 'border-yellow-500' : 'border-blue-500'}
                                                `}
                                                title={task.title}
                                            >
                                                <div className="font-bold truncate">{task.title}</div>
                                                {contact && (
                                                    <div className="opacity-70 truncate mt-0.5 flex items-center gap-1">
                                                        <UserIcon size={10} />
                                                        {contact.firstName}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <TaskModal 
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedTask(undefined);
                }}
                task={selectedTask}
            />
        </div>
    );
};
