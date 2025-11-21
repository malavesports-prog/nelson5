

export enum RoomStatus {
  Available = 'Disponible',
  Occupied = 'Ocupado',
  Cleaning = 'Limpieza',
  OutOfOrder = 'Fuera de Servicio',
}

// NUEVO: Enum para el tipo de habitación
export enum RoomType {
    DobleIndividual = 'Doble Individual',
    MatrimonialEjecutiva = 'Matrimonial Ejecutiva',
    MatrimonialSencilla = 'Matrimonial Sencilla',
    CuadrupleMatrimonial = 'Cuádruple Matrimonial',
    Suite = 'Suite',
    Triple = 'Triple',
    CuadrupleIndividual = 'Cuádruple Individual',
    Queen = 'Queen',
}


// NUEVO: Enum para el estado de la reserva
export enum BookingStatus {
  Reserved = 'Reservada',
  Occupied = 'Ocupada',
  VacantDirty = 'Vacante Sucia',
  Clean = 'Limpia',
  Mantenimiento = 'Mantenimiento',
}

// NUEVO: Enum para el estado del pago
export enum PaymentStatus {
    Paid = 'Pagado',
    Unpaid = 'Por Pagar',
}

// NUEVO: Enum para la forma de pago
export enum PaymentMethod {
    Divisas = 'Divisas',
    PagoMovil = 'Pago Móvil',
    TransferenciaBs = 'Transferencia Bs',
    TransferenciaDivisas = 'Transferencia Divisas',
    BsEfectivo = 'Bs Efectivo',
    Debito = 'Débito', // NUEVA OPCIÓN
}

// NUEVO: Enum para el estado civil
export enum MaritalStatus {
    Single = 'Soltero/a',
    Married = 'Casado/a',
    Divorced = 'Divorciado/a',
    Widowed = 'Viudo/a',
    NotSpecified = 'No especificado',
}

export interface Companion {
  guestFirstName: string;
  guestLastName: string;
  guestId: string;
  guestDob: string;
  guestMaritalStatus: MaritalStatus;
  guestNationality: string;
  guestOccupation: string;
}

export interface Room {
  id: string; // ACTUALIZADO a string
  type: RoomType; // NUEVO CAMPO
  status: RoomStatus;
  guestName?: string;
  checkInDate?: string;
  checkOutDate?: string;
}

// ACTUALIZADO: Interfaz Booking con nuevos campos
export interface Booking {
  id: string;
  roomId: string; // ACTUALIZADO a string
  guestFirstName: string;
  guestLastName: string;
  guestId: string; // Cédula
  guestPhone: string; // NUEVO CAMPO: Teléfono
  guestDob: string; // Fecha de nacimiento
  guestMaritalStatus: MaritalStatus; // NUEVO CAMPO
  guestNationality: string; // Nacionalidad
  guestOccupation: string;
  guestCompany: string;
  guestCityOfOrigin: string;
  guestCityOfDestination: string;
  notes: string;
  checkInDate: string;
  checkOutDate: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod; // NUEVO CAMPO
  companions: Companion[];
}