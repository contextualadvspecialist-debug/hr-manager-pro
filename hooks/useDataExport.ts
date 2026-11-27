
import { useCallback } from 'react';
import saveAs from 'file-saver';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '../services/db';
import type { ToastMessage } from '../types';

type AddToast = (message: string, type: ToastMessage['type']) => void;

export const useDataExport = (addToast: AddToast) => {

  const handleBackup = useCallback(async () => {
    const allData = {
      contacts: await db.contacts.toArray(),
      usefulNotes: await db.usefulNotes.toArray(),
      income: await db.income.toArray(),
      tariffs: await db.tariffs.toArray(),
      timelineEvents: await db.timelineEvents.toArray(),
      aiPresets: await db.aiPresets.toArray(),
      templates: await db.templates.toArray(),
      scripts: await db.scripts.toArray(),
    };
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
    saveAs(blob, `hr_manager_backup_${new Date().toISOString().split('T')[0]}.json`);
    addToast('Резервная копия создана', 'success');
  }, [addToast]);

  const handleExportToExcel = useCallback(async () => {
    try {
      const contactsToExport = await db.contacts.toArray();
      const exportData = contactsToExport.map(c => ({
        'Имя': c.firstName,
        'Фамилия': c.lastName,
        'Телефон': c.phoneNumber,
        'Дата рождения': c.birthDate ? new Date(c.birthDate).toLocaleDateString('ru-RU') : '',
        'Дата регистрации': c.registrationDate,
        'Город': c.city,
        'Вакансия': c.vacancy,
        'Статус': c.status,
        'Сообщение': c.message,
        'Сообщ. 1 Статус': c.messageStatus?.[0] === 'sent' ? 'Отправлено' : 'Не отправлено',
        'Сообщ. 1 Дата': c.messageSentDates?.[0] ? new Date(c.messageSentDates[0]).toLocaleString('ru-RU') : '',
        'Сообщ. 1 Канал': c.messageChannels?.[0] || '',
        'Сообщ. 2 Статус': c.messageStatus?.[1] === 'sent' ? 'Отправлено' : 'Не отправлено',
        'Сообщ. 2 Дата': c.messageSentDates?.[1] ? new Date(c.messageSentDates[1]).toLocaleString('ru-RU') : '',
        'Сообщ. 2 Канал': c.messageChannels?.[1] || '',
        'Сообщ. 3 Статус': c.messageStatus?.[2] === 'sent' ? 'Отправлено' : 'Не отправлено',
        'Сообщ. 3 Дата': c.messageSentDates?.[2] ? new Date(c.messageSentDates[2]).toLocaleString('ru-RU') : '',
        'Сообщ. 3 Канал': c.messageChannels?.[2] || '',
        'Сообщ. 4 Статус': c.messageStatus?.[3] === 'sent' ? 'Отправлено' : 'Не отправлено',
        'Сообщ. 4 Дата': c.messageSentDates?.[3] ? new Date(c.messageSentDates[3]).toLocaleString('ru-RU') : '',
        'Сообщ. 4 Канал': c.messageChannels?.[3] || '',
        'Передумал': c.changedMind ? 'Да' : 'Нет',
        'Другие причины': c.otherReason ? 'Да' : 'Нет',
        'Возврат отправлен': c.reengagementMessageSent ? 'Да' : 'Нет',
        'Возврат Канал': c.reengagementChannel || '',
        'Возврат Дата': c.reengagementDate ? new Date(c.reengagementDate).toLocaleString('ru-RU') : '',
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Контакты");
      
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
      
      saveAs(blob, `contacts_export_${new Date().toISOString().split('T')[0]}.xlsx`);
      addToast('Экспорт завершен успешно', 'success');
    } catch (error) {
      console.error(error);
      addToast('Ошибка при экспорте', 'error');
    }
  }, [addToast]);

  const handleExportToPDF = useCallback(async () => {
    addToast('Подготовка PDF...', 'info');
    try {
        const contactsToExport = await db.contacts.toArray();
        const doc = new jsPDF();

        const fontUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf';
        const response = await fetch(fontUrl);
        if (!response.ok) throw new Error('Не удалось загрузить шрифт');
        const fontBuffer = await response.arrayBuffer();
        
        const fontName = 'Roboto-Regular.ttf';
        let binary = '';
        const bytes = new Uint8Array(fontBuffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const base64Font = btoa(binary);
        
        doc.addFileToVFS(fontName, base64Font);
        doc.addFont(fontName, 'Roboto', 'normal');
        doc.setFont('Roboto');

        const tableColumn = ["Имя", "Фамилия", "Телефон", "Город", "Вакансия", "Статус", "Дата рег."];
        const tableRows = contactsToExport.map(c => [
            c.firstName,
            c.lastName,
            c.phoneNumber,
            c.city,
            c.vacancy,
            c.status,
            new Date(c.registrationDate).toLocaleDateString('ru-RU')
        ]);

        doc.text("Отчет по всем контактам", 14, 15);
        doc.setFontSize(10);
        doc.text(`Сгенерировано: ${new Date().toLocaleString('ru-RU')}`, 14, 22);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 28,
            styles: {
                font: 'Roboto',
                fontSize: 8,
            },
            headStyles: {
                fillColor: [78, 205, 196],
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            }
        });

        doc.save(`contacts_report_${new Date().toISOString().split('T')[0]}.pdf`);
        addToast('PDF успешно создан', 'success');

    } catch (error) {
        console.error(error);
        addToast('Ошибка при создании PDF', 'error');
    }
  }, [addToast]);

  const handleRestore = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const json = JSON.parse(event.target?.result as string);
            
            await db.transaction('rw', [db.contacts, db.usefulNotes, db.income, db.tariffs, db.timelineEvents, db.aiPresets, db.templates, db.scripts], async () => {
                await db.contacts.clear();
                await db.usefulNotes.clear();
                await db.income.clear();
                await db.tariffs.clear();
                await db.timelineEvents.clear();
                await db.aiPresets.clear();
                await db.templates.clear();
                await db.scripts.clear();
                
                if (json.contacts) await db.contacts.bulkAdd(json.contacts);
                if (json.usefulNotes) await db.usefulNotes.bulkAdd(json.usefulNotes);
                if (json.income) await db.income.bulkAdd(json.income);
                if (json.tariffs) await db.tariffs.bulkAdd(json.tariffs);
                if (json.timelineEvents) await db.timelineEvents.bulkAdd(json.timelineEvents);
                if (json.aiPresets) await db.aiPresets.bulkAdd(json.aiPresets);
                if (json.templates) await db.templates.bulkAdd(json.templates);
                if (json.scripts) await db.scripts.bulkAdd(json.scripts);
            });
            
            addToast('Данные успешно восстановлены', 'success');
            setTimeout(() => window.location.reload(), 1500);
        } catch (e) {
            console.error(e);
            addToast('Ошибка восстановления (неверный формат)', 'error');
        }
    };
    reader.readAsText(file);
  }, [addToast]);

  return {
    handleBackup,
    handleExportToExcel,
    handleExportToPDF,
    handleRestore,
  };
};
