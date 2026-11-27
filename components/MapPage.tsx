
import React, { useEffect, useRef, useMemo } from 'react';
import type { Contact } from '../types';
import { cityCoordinates } from '../utils/cityCoordinates';
import { NeumorphicButton } from './NeumorphicButton';
import { PlusIcon, CheckCircleIcon, UserIcon, MapPinIcon } from './icons';

interface MapPageProps {
    contacts: Contact[];
    accentColor: string;
    theme: 'light' | 'dark';
}

interface CityStats {
    total: number;
    active: number;
    pending: number;
    conversion: number;
}

// Define types for the global L variable (Leaflet)
declare const L: any;

const isActive = (contact: Contact): boolean => {
    return String(contact.status || '').toLowerCase() === 'активный';
};

export const MapPage: React.FC<MapPageProps> = ({ contacts, accentColor, theme }) => {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);

    // Aggregate data by city with detailed stats
    const cityData = useMemo<Record<string, CityStats>>(() => {
        const counts: Record<string, CityStats> = {};

        contacts.forEach(contact => {
            const city = contact.city?.trim();
            if (!city) return;

            // Normalize city name if needed, currently using raw
            const normalizedCity = city; 

            if (cityCoordinates[normalizedCity]) {
                if (!counts[normalizedCity]) {
                    counts[normalizedCity] = { total: 0, active: 0, pending: 0, conversion: 0 };
                }
                
                counts[normalizedCity].total++;
                
                if (isActive(contact)) {
                    counts[normalizedCity].active++;
                } else {
                    // Assuming non-active are pending (Created, Invited, etc.)
                    // You might want to exclude 'Rejected' if you have that status explicitly
                    counts[normalizedCity].pending++;
                }
            }
        });

        // Calculate conversion for each city
        Object.keys(counts).forEach(city => {
            const stats = counts[city];
            stats.conversion = stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0;
        });

        return counts;
    }, [contacts]);

    const totalActive = useMemo(() => contacts.filter(isActive).length, [contacts]);

    useEffect(() => {
        if (!mapRef.current || typeof L === 'undefined') return;

        // Initialize map if not already done
        if (!mapInstanceRef.current) {
            mapInstanceRef.current = L.map(mapRef.current, {
                center: [55.7558, 37.6173], // Moscow default
                zoom: 4,
                zoomControl: false,
                attributionControl: false,
                scrollWheelZoom: true,
            });
        }
        
        const map = mapInstanceRef.current;

        // Clear standard tile layers
        map.eachLayer((layer: any) => {
            if (layer instanceof L.TileLayer) {
                map.removeLayer(layer);
            }
        });

        // Use CartoDB tiles for a clean look that blends well
        const tileUrl = theme === 'dark' 
            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
            : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
        
        const tiles = L.tileLayer(tileUrl, {
            maxZoom: 19,
            subdomains: 'abcd',
            opacity: 0.8 // Slight transparency to blend with bg-base underneath
        });
        
        tiles.addTo(map);

        // Clear existing markers
        markersRef.current.forEach(marker => map.removeLayer(marker));
        markersRef.current = [];

        // Add Neumorphic Markers
        (Object.entries(cityData) as [string, CityStats][]).forEach(([city, data]) => {
            const coords = cityCoordinates[city];
            if (coords) {
                // Calculate dynamic size based on total count (logarithmic)
                const baseSize = 36;
                const scaleFactor = Math.min(Math.log(data.total + 1) * 10, 40); 
                const size = baseSize + scaleFactor;
                
                const activeRate = data.total > 0 ? data.active / data.total : 0;

                // Marker HTML Structure (The Circle)
                const iconHtml = `
                    <div class="relative w-full h-full rounded-full bg-base shadow-neumorphic flex items-center justify-center transition-transform duration-300 hover:scale-110 group border border-transparent hover:border-border-color/20">
                        <div class="w-[70%] h-[70%] rounded-full bg-base shadow-neumorphic-inset flex items-center justify-center relative overflow-hidden">
                            <div class="absolute inset-0 opacity-30" style="background-color: ${accentColor}; opacity: ${0.1 + (activeRate * 0.4)}"></div>
                            <div class="relative z-10 font-bold text-text-primary text-xs pointer-events-none">${data.total}</div>
                        </div>
                        ${activeRate > 0.5 ? 
                            `<div class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-success border-2 border-base shadow-sm"></div>` : ''
                        }
                    </div>
                `;

                const customIcon = L.divIcon({
                    className: 'bg-transparent', // Remove default white square
                    html: iconHtml,
                    iconSize: [size, size],
                    iconAnchor: [size / 2, size / 2], // Center the icon
                    popupAnchor: [0, -size / 2]
                });
                
                const marker = L.marker([coords.lat, coords.lng], { icon: customIcon });

                // Popup Content - Explicitly styled with current data
                const popupContent = `
                    <div class="p-4 min-w-[260px] font-sans" style="color: var(--color-text-primary);">
                        <div class="flex justify-between items-center mb-4 pb-2 border-b" style="border-color: var(--color-border-color);">
                            <h3 class="font-bold text-lg leading-tight truncate mr-2" style="max-width: 150px;" title="${city}">${city}</h3>
                            <span class="text-[11px] font-bold px-2 py-1 rounded-lg whitespace-nowrap" style="background-color: var(--color-base); box-shadow: inset 2px 2px 5px var(--color-shadow-dark), inset -2px -2px 5px var(--color-shadow-light); color: var(--color-text-secondary);">
                                ${data.conversion}% conv.
                            </span>
                        </div>
                        <div class="space-y-3">
                            <div class="flex justify-between items-center">
                                <div class="flex items-center gap-2" style="color: var(--color-text-secondary);">
                                    <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background-color: ${accentColor}; box-shadow: 0 0 5px ${accentColor};"></span>
                                    <span class="text-sm">Зарегистрировалось</span>
                                </div>
                                <span class="font-bold text-base" style="color: var(--color-text-primary);">${data.total}</span>
                            </div>
                            <div class="flex justify-between items-center">
                                <div class="flex items-center gap-2" style="color: var(--color-text-secondary);">
                                    <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background-color: var(--color-success); box-shadow: 0 0 5px var(--color-success);"></span>
                                    <span class="text-sm">Активные</span>
                                </div>
                                <span class="font-bold text-base" style="color: var(--color-text-primary);">${data.active}</span>
                            </div>
                            <div class="flex justify-between items-center">
                                <div class="flex items-center gap-2" style="color: var(--color-text-secondary);">
                                    <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background-color: var(--color-warning); box-shadow: 0 0 5px var(--color-warning);"></span>
                                    <span class="text-sm">В ожидании</span>
                                </div>
                                <span class="font-bold text-base" style="color: var(--color-text-primary);">${data.pending}</span>
                            </div>
                        </div>
                    </div>
                `;

                marker.bindPopup(popupContent, {
                    className: 'neumorphic-popup', 
                    closeButton: false,
                    autoPan: true,
                    maxWidth: 320
                });
                
                marker.addTo(map);
                markersRef.current.push(marker);
            }
        });

    }, [cityData, theme, accentColor]);

    // Custom Zoom Handlers
    const handleZoomIn = () => {
        if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
    }
    const handleZoomOut = () => {
        if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
    }

    return (
        <div className="h-full w-full flex gap-4 p-4 md:p-6 overflow-hidden">
             {/* Map Container - The "Well" */}
            <div className="flex-grow h-full rounded-3xl relative bg-base p-2 shadow-neumorphic">
                 
                 {/* The actual map div inside creates the inset effect */}
                 <div className="w-full h-full rounded-2xl overflow-hidden shadow-neumorphic-inset relative z-0 border-4 border-base">
                     
                     {/* Overlay to blend map with theme */}
                     <div className="absolute inset-0 pointer-events-none z-[400] mix-blend-overlay opacity-20 bg-base"></div>
                     
                     <div id="map" ref={mapRef} className="h-full w-full z-0 outline-none" style={{ background: theme === 'dark' ? '#242424' : '#e0e5ec' }} />
                 </div>
                 
                 {/* Floating Neumorphic Controls */}
                 
                 {/* Legend */}
                 <div className="absolute top-6 right-6 z-[500] bg-base p-4 rounded-2xl shadow-neumorphic border border-white/5 max-w-xs animate-fade-in-up">
                     <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-text-primary text-sm">География</h3>
                        <div className="w-2 h-2 rounded-full bg-accent animate-pulse"></div>
                     </div>
                     
                     <div className="space-y-3">
                         <div className="flex items-center gap-3 text-xs p-2 rounded-xl bg-base shadow-neumorphic-inset">
                             <div className="flex -space-x-2">
                                 <div className="w-6 h-6 rounded-full bg-base shadow-neumorphic flex items-center justify-center z-10 text-[8px] font-bold text-text-secondary">S</div>
                                 <div className="w-8 h-8 rounded-full bg-base shadow-neumorphic flex items-center justify-center z-0 text-[10px] font-bold text-text-primary -ml-2">L</div>
                             </div>
                             <span className="text-text-secondary leading-tight">Размер круга зависит от кол-ва кандидатов</span>
                         </div>
                     </div>
                 </div>
                 
                 {/* Zoom Controls */}
                 <div className="absolute bottom-6 right-6 z-[500] flex flex-col gap-4">
                     <NeumorphicButton 
                        shape="circle" 
                        onClick={handleZoomIn} 
                        className="!w-12 !h-12 !p-0 flex items-center justify-center font-bold text-lg"
                        aria-label="Приблизить"
                    >
                         +
                     </NeumorphicButton>
                     <NeumorphicButton 
                        shape="circle" 
                        onClick={handleZoomOut} 
                        className="!w-12 !h-12 !p-0 flex items-center justify-center font-bold text-lg"
                        aria-label="Отдалить"
                    >
                         −
                     </NeumorphicButton>
                 </div>

                 {/* Stats Summary (Bottom Left) */}
                 <div className="absolute bottom-6 left-6 z-[500] flex gap-4 pointer-events-none flex-wrap">
                     <div className="bg-base px-4 py-2 rounded-xl shadow-neumorphic flex items-center gap-3 pointer-events-auto">
                         <div className="w-8 h-8 rounded-full bg-base shadow-neumorphic-inset flex items-center justify-center text-warning">
                             <MapPinIcon size={16} />
                         </div>
                         <div className="flex flex-col">
                             <span className="text-[10px] text-text-secondary uppercase font-bold">Города</span>
                             <span className="text-lg font-bold text-text-primary leading-none">{Object.keys(cityData).length}</span>
                         </div>
                     </div>
                     <div className="bg-base px-4 py-2 rounded-xl shadow-neumorphic flex items-center gap-3 pointer-events-auto">
                         <div className="w-8 h-8 rounded-full bg-base shadow-neumorphic-inset flex items-center justify-center text-accent">
                             <UserIcon size={16} />
                         </div>
                         <div className="flex flex-col">
                             <span className="text-[10px] text-text-secondary uppercase font-bold">Всего</span>
                             <span className="text-lg font-bold text-text-primary leading-none">{contacts.length}</span>
                         </div>
                     </div>
                     <div className="bg-base px-4 py-2 rounded-xl shadow-neumorphic flex items-center gap-3 pointer-events-auto">
                         <div className="w-8 h-8 rounded-full bg-base shadow-neumorphic-inset flex items-center justify-center text-success">
                             <CheckCircleIcon size={16} />
                         </div>
                         <div className="flex flex-col">
                             <span className="text-[10px] text-text-secondary uppercase font-bold">Активные</span>
                             <span className="text-lg font-bold text-text-primary leading-none">{totalActive}</span>
                         </div>
                     </div>
                 </div>

            </div>
        </div>
    );
};
