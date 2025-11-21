
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Room, Booking } from './types';
import BookingModal from './components/BookingModal';
import BookingDetailsModal from './components/BookingDetailsModal';
import CalendarView from './components/CalendarView';
import GuestBookView from './components/GuestBookView';
import GuestBookingWizard from './components/GuestBookingWizard';
import Login from './components/Login';
import Loader from './components/Loader';
import * as mockService from './services/mockGoogleSheetsService';
import * as supabaseService from './services/supabaseService';
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon, FullScreenIcon, ExitFullScreenIcon, DownloadIcon, UploadIcon, LogoutIcon } from './components/icons';
import { Logo } from './components/Logo';
import { supabase } from './supabaseClient';

type View = 'calendar' | 'guestBook';

// Helper function to get the start of the week (Monday)
const getWeekStart = (d: Date) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(date.setDate(diff));
};

// Helper function to get the end of the week (Sunday)
const getWeekEnd = (d: Date) => {
  const weekStart = getWeekStart(d);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  return weekEnd;
};

const App: React.FC = () => {
  // Auth State
  const [session, setSession] = useState<any>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('calendar');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isGuestMode, setIsGuestMode] = useState<boolean>(false);

  // State for modals
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [bookingStartDate, setBookingStartDate] = useState<string | null>(null);

  // Determinar qué servicio usar
  const service = isDemoMode ? mockService : supabaseService;

  // Check Auth Session on Mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleFullScreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      console.log(`Fetching data from ${isDemoMode ? 'Mock' : 'Supabase'} Service...`);
      
      // Paso 1: Obtener datos
      let roomsData = await service.getRoomsData();
      const bookingsData = await service.getBookingsData();
      
      // Paso 2: Si estamos en modo Real (Supabase) y no hay habitaciones, crearlas automáticamente.
      if (!isDemoMode && roomsData.length === 0) {
          console.log("No se encontraron habitaciones. Inicializando...");
          await supabaseService.initializeDefaultRooms();
          // Volver a cargar las habitaciones recién creadas
          roomsData = await service.getRoomsData();
      }

      setRooms(roomsData);
      setBookings(bookingsData);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error desconocido al cargar los datos.');
      }
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [isDemoMode, service]);

  useEffect(() => {
    if (session || isDemoMode) {
        fetchData();
    }
  }, [fetchData, session, isDemoMode]);

  const handleLogout = async () => {
    if (isDemoMode) {
        setIsDemoMode(false);
    } else {
        await supabase.auth.signOut();
    }
    setBookings([]);
    setRooms([]);
  };

  const handleDateChange = (offset: number) => {
    setCurrentDate(prev => {
        const newDate = new Date(prev);
        if (activeView === 'calendar') {
            newDate.setDate(1); 
            newDate.setMonth(newDate.getMonth() + offset);
        } else { 
            newDate.setDate(newDate.getDate() + (offset * 7));
        }
        return newDate;
    });
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  const handleBookRoom = (room: Room, date: string) => {
    setSelectedRoom(room);
    setBookingStartDate(date);
    setIsBookingModalOpen(true);
  };

  const handleViewBookingDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsDetailsModalOpen(true);
  };

  const handleCreateBooking = async (bookingData: Omit<Booking, 'id'>) => {
    setIsSubmitting(true);
    try {
      const newBooking = await service.addBooking(bookingData);
      setBookings(prev => [...prev, newBooking]);
      setIsBookingModalOpen(false);
      setSelectedRoom(null);
      setBookingStartDate(null);
    } catch (err) {
      if (err instanceof Error) {
        alert(`Error al reservar: ${err.message}`);
      } else {
        alert('Ocurrió un error inesperado.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleUpdateBooking = async (updatedBookingData: Booking) => {
    setIsSubmitting(true);
    try {
        const updatedBooking = await service.updateBooking(updatedBookingData);
        setBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
        setIsDetailsModalOpen(false);
        setSelectedBooking(null);
    } catch (err) {
        if (err instanceof Error) {
            alert(`Error al actualizar: ${err.message}`);
        } else {
            alert('Ocurrió un error inesperado.');
        }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    setIsSubmitting(true);
    try {
        await service.deleteBooking(bookingId);
        setBookings(prev => prev.filter(b => b.id !== bookingId));
        setIsDetailsModalOpen(false);
        setSelectedBooking(null);
    } catch (err) {
        if (err instanceof Error) {
            alert(`Error al cancelar: ${err.message}`);
        } else {
            alert('Ocurrió un error inesperado.');
        }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportData = () => {
    // Solo funciona en modo demo o con datos locales del estado
    try {
        const backupData = {
            rooms: rooms,
            bookings: bookings,
            exportedAt: new Date().toISOString(),
        };

        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const dateStr = new Date().toISOString().split('T')[0];
        a.download = `backup-lacasa-hotel-${dateStr}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        alert('Datos exportados con éxito.');

    } catch (error) {
        console.error('Error al exportar los datos:', error);
        alert('Ocurrió un error al exportar los datos.');
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const text = e.target?.result;
            if (typeof text !== 'string') {
                throw new Error('El archivo no es válido.');
            }
            const data = JSON.parse(text);

            if (!data.bookings || !Array.isArray(data.bookings)) {
                 throw new Error('El archivo de respaldo no tiene el formato correcto.');
            }

            const confirmed = window.confirm(
                'Importar datos sobrescribirá la vista actual. (Nota: En modo Supabase, esto no guarda en la BD automáticamente, solo en vista local).'
            );

            if (confirmed) {
               setBookings(data.bookings);
               alert('Datos importados a la vista local.');
            }

        } catch (error) {
            console.error('Error al importar los datos:', error);
            if(error instanceof Error) {
                alert(`Error al importar: ${error.message}`);
            } else {
                alert('Ocurrió un error desconocido al procesar el archivo.');
            }
        } finally {
            if(fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };
    reader.readAsText(file);
  };

  const headerTitle = useMemo(() => {
    if (activeView === 'calendar') {
      return currentDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
    }
    const weekStart = getWeekStart(currentDate);
    const weekEnd = getWeekEnd(currentDate);
    const formatOptions: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    const startStr = weekStart.toLocaleDateString('es-ES', formatOptions);
    const endStr = weekEnd.toLocaleDateString('es-ES', formatOptions);
    return `Semana: ${startStr} - ${endStr}`;
  }, [currentDate, activeView]);

  // Auth Guard
  if (loadingAuth) return <div className="h-screen flex items-center justify-center"><Loader /></div>;

  if (!session && !isDemoMode) {
      return <Login onLoginSuccess={() => {}} onDemoLogin={() => setIsDemoMode(true)} />;
  }

  // IF GUEST MODE IS ACTIVE, RENDER ONLY THE GUEST INTERFACE
  if (isGuestMode) {
    return (
        <GuestBookingWizard 
            rooms={rooms}
            bookings={bookings}
            onBook={handleCreateBooking}
            onExit={() => setIsGuestMode(false)}
        />
    );
  }

  return (
    <div className="h-screen flex flex-col text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/50">
      <header className="bg-white dark:bg-slate-800 shadow-md z-20">
        <div className="container mx-auto px-4 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10 rounded-full" />
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Residencias Jafer</h1>
                {isDemoMode && <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded font-bold">MODO DEMO</span>}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
                onClick={() => setIsGuestMode(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm px-3 py-2 rounded-md font-medium transition shadow hidden md:block"
            >
                📱 App Huésped
            </button>
            
            <div className="hidden sm:flex items-center gap-2">
                <button onClick={() => handleDateChange(-1)} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2">
                    <CalendarIcon className="w-6 h-6 text-slate-500"/>
                    <span className="font-semibold text-xl capitalize w-48 text-center">{headerTitle}</span>
                </div>
                <button onClick={() => handleDateChange(1)} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                <ChevronRightIcon className="w-6 h-6" />
                </button>
            </div>

            <button onClick={goToToday} className="px-4 py-2 text-base font-semibold border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition hidden sm:block">
                Hoy
            </button>
            <div className='flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 ml-2 pl-3'>
                {/* Deshabilitar export/import en modo real por ahora para evitar conflictos simples */}
                {isDemoMode && (
                    <>
                        <button
                        onClick={handleExportData}
                        className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                        title="Exportar Datos (Backup)"
                        aria-label="Exportar Datos"
                        >
                        <DownloadIcon className="w-5 h-5" />
                        </button>
                        <button
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                        title="Importar Datos (Restaurar)"
                        aria-label="Importar Datos"
                        >
                        <UploadIcon className="w-5 h-5" />
                        </button>
                    </>
                )}
                <button
                  onClick={toggleFullScreen}
                  className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                  title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  aria-label="Pantalla completa"
                >
                  {isFullscreen ? <ExitFullScreenIcon className="w-5 h-5" /> : <FullScreenIcon className="w-5 h-5" />}
                </button>
                
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 transition ml-1"
                  title="Cerrar Sesión"
                >
                  <LogoutIcon className="w-5 h-5" />
                </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-2 sm:p-4 flex-grow flex flex-col overflow-hidden">
        <div className="mb-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <nav className="-mb-px flex space-x-6" aria-label="Tabs">
            <button
              onClick={() => setActiveView('calendar')}
              className={`${
                activeView === 'calendar'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
              } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-base transition-colors`}
            >
              Calendario
            </button>
            <button
              onClick={() => setActiveView('guestBook')}
              className={`${
                activeView === 'guestBook'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'
              } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-base transition-colors`}
            >
              Libro de Huéspedes
            </button>
          </nav>
          
          <div className="sm:hidden flex items-center gap-1">
             <button onClick={() => handleDateChange(-1)} className="p-1"><ChevronLeftIcon className="w-5 h-5" /></button>
             <span className="text-sm font-semibold">{currentDate.toLocaleString('es-ES', { month: 'short' })}</span>
             <button onClick={() => handleDateChange(1)} className="p-1"><ChevronRightIcon className="w-5 h-5" /></button>
          </div>
        </div>


        {isLoading ? (
          <div className="flex-grow flex items-center justify-center">
            <Loader />
          </div>
        ) : error ? (
          <div className="text-center text-red-500 bg-red-100 dark:bg-red-900/50 p-4 rounded-lg mt-8">
            <p className="font-bold">Error al Cargar Datos</p>
            <p>{error}</p>
            <button onClick={fetchData} className="mt-2 px-4 py-1 text-sm font-semibold border border-red-300 dark:border-red-600 rounded-md hover:bg-red-200 dark:hover:bg-red-900/80 transition">
                Reintentar
            </button>
          </div>
        ) : (
          <>
            {activeView === 'calendar' && (
              <CalendarView
                rooms={rooms}
                bookings={bookings}
                currentDate={currentDate}
                onBookRoom={handleBookRoom}
                onViewBookingDetails={handleViewBookingDetails}
              />
            )}
            {activeView === 'guestBook' && <GuestBookView bookings={bookings} currentDate={currentDate} />}
          </>
        )}
      </main>
      
      <input 
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        className="hidden" 
      />

      <BookingModal
        isOpen={isBookingModalOpen}
        room={selectedRoom}
        startDate={bookingStartDate}
        onClose={() => setIsBookingModalOpen(false)}
        onBook={handleCreateBooking}
        isBooking={isSubmitting}
        existingBookings={bookings}
      />
      
      <BookingDetailsModal
        isOpen={isDetailsModalOpen}
        booking={selectedBooking}
        rooms={rooms}
        bookings={bookings}
        onClose={() => setIsDetailsModalOpen(false)}
        onUpdate={handleUpdateBooking}
        onDelete={handleDeleteBooking}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default App;
