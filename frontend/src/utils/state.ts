import {Contacts, Movie, Session, Ticket} from "./api.ts";

export type Modals = 'schedule' | 'places' | 'basket' | 'contacts' | 'success';

export interface AppState {
    films: Movie[];
    selectedFilm: string | null;
    schedule: Session[];
    selectedSession: string | null;
    basket: Ticket[];
    contacts: Contacts;
    modal: Modals | null;
    message: string;
    isError: boolean;
}

export type Actions =
    | { type: 'setFilms', payload: Movie[] }
    | { type: 'selectFilm', payload: string }
    | { type: 'setSchedule', payload: Session[] }
    | { type: 'selectSession', payload: string }
    | { type: 'addToBasket', payload: string }
    | { type: 'removeFromBasket', payload: string }
    | { type: 'setContacts', payload: Contacts }
    | { type: 'openModal', payload: Modals }
    | { type: 'closeModal' }
    | { type: 'clearBasket' };

export const initialState: AppState = {
    films: [],
    selectedFilm: null,
    schedule: [],
    selectedSession: null,
    basket: [],
    contacts: {
        email: '',
        phone: ''
    },
    modal: null,
    message: '',
    isError: false
};

export const getTicketKey = ({ film, session, row, seat }: Ticket) =>
    `${film}:${session}:${row}:${seat}`;

const addTicket = (state: AppState, key: string): AppState => {
    const session = state.schedule.find(session => session.id === state.selectedSession);
    if (!session) return state;

    const [row, seat] = key.split(':').map(Number);
    const ticket: Ticket = {
        film: session.film,
        session: session.id,
        daytime: session.daytime,
        day: session.day,
        time: session.time,
        row,
        seat,
        price: session.price
    };
    const ticketKey = getTicketKey(ticket);
    return state.basket.some(item => getTicketKey(item) === ticketKey)
        ? removeTicket(state, ticketKey)
        : { ...state, basket: [...state.basket, ticket] };
};

const removeTicket = (state: AppState, key: string): AppState => {
    return {
        ...state,
        basket: state.basket.filter(ticket => getTicketKey(ticket) !== key)
    };
}

const validateOrder = (state: AppState): AppState => {
    const errors = [];
    //validate email with regexp
    if (state.contacts.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(state.contacts.email)) {
        errors.push('Некорректный email');
    }
    //validate phone with regexp
    const phone = state.contacts.phone.replace(/[\s()-]/g, '');
    if (state.contacts.phone && !/^\+7\d{10}$/.test(phone)) {
        errors.push('Некорректный телефон');
    }

    if (errors.length === 0) {
        return {
            ...state,
            message: '',
            isError: false
        };
    } else {
        return {
            ...state,
            message: errors.join('; '),
            isError: true
        };
    }
}

export function appReducer(state: AppState, action: Actions): AppState {
    switch (action.type) {
        case 'setFilms':
            return {
                ...state,
                films: action.payload,
                selectedFilm: action.payload[0]?.id ?? null
            };
        case 'selectFilm':
            return {
                ...state,
                selectedFilm: action.payload
            };
        case 'setSchedule':
            return {
                ...state,
                schedule: action.payload,
                selectedSession: null,
                modal: 'schedule'
            };
        case 'selectSession':
            return {
                ...state,
                selectedSession: action.payload
            };
        case 'addToBasket': return addTicket(state, action.payload);
        case 'removeFromBasket': return removeTicket(state, action.payload);
        case 'setContacts':
            return validateOrder({
                ...state,
                contacts: action.payload
            });
        case 'openModal':
            return {
                ...state,
                modal: action.payload
            };
        case 'closeModal':
            return {
                ...state,
                modal: null
            };
        case 'clearBasket':
            return {
                ...state,
                selectedSession: null,
                basket: []
            };
    }
    return state;
}
