import {ReactNode, Reducer, useEffect, useReducer, useRef, useState} from "react";
import {Actions, appReducer, AppState, getTicketKey, initialState, Modals} from "../utils/state.ts";
import {Contacts, FilmAPI, IFilmAPI} from "../utils/api.ts";
import {API_URL, CDN_URL} from "../utils/constants.ts";
import {Button} from "../components/Button/Button.tsx";

const flow : Record<Modals, { next: Modals | null, prev: Modals | null }> = {
    'schedule': { next: 'places', prev: null },
    'places': { next: 'basket', prev: 'schedule' },
    'basket': { next: 'contacts', prev: 'places' },
    'contacts': { next: 'success', prev: 'basket' },
    'success': { next: null, prev: 'contacts' }
};

export function useAppState() {
    const [state, dispatch] = useReducer<Reducer<AppState, Actions>>(appReducer, initialState);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderError, setOrderError] = useState('');
    const [loadError, setLoadError] = useState('');
    const latestScheduleRequest = useRef(0);

    const [api] = useState<IFilmAPI>(() => new FilmAPI(
        CDN_URL,
        API_URL
    ));

    const preview = state.films.find(film => film.id === state.selectedFilm);
    const session = state.schedule.find(session => session.id === state.selectedSession);
    const basket = state.basket.map(ticket => ({
        id: getTicketKey(ticket),
        place: `${ticket.row} ряд, ${ticket.seat} место`,
        price: `${ticket.price}₽`,
        session: `${ticket.day} ${ticket.time}`
    }));

    const setSelectedFilm = (id: string) => {
        latestScheduleRequest.current += 1;
        setLoadError('');
        dispatch({ type: 'selectFilm', payload: id });
    };
    const selectSession = (id: string) => dispatch({ type: 'selectSession', payload: id });
    const selectPlace = (place: string) => dispatch({ type: 'addToBasket', payload: place });
    const removeTicket = (place: string) => dispatch({ type: 'removeFromBasket', payload: place });
    const closeModal = () => dispatch({ type: 'closeModal' });
    const setContacts = (contacts: Contacts) => {
        setOrderError('');
        dispatch({ type: 'setContacts', payload: contacts });
    };

    const orderTickets = async () => {
        setIsSubmitting(true);
        setOrderError('');
        try {
            await api.orderTickets({
                email: state.contacts.email,
                phone: state.contacts.phone,
                tickets: state.basket
            });
            dispatch({ type: 'clearBasket' });
            dispatch({ type: 'openModal', payload: 'success' });
        } catch (error) {
            setOrderError(typeof error === 'string' ? error : 'Не удалось оформить заказ.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const go = (direction: 'next' | 'prev') => () => {
        if (state.modal) {
            const next = flow[state.modal][direction];
            if (next === 'contacts') setOrderError('');
            if (next) dispatch({ type: 'openModal', payload: next });
            else dispatch({ type: 'closeModal' });
        }
    };

    const getAction = () => {
        const actions: Record<Modals, ReactNode | null> = {
            'schedule': <Button
                label={"Выбрать места"}
                onClick={go('next')}
                disabled={!state.selectedSession}
            />,
            'places': <Button
                label={"В корзину"}
                onClick={go('next')}
                disabled={state.basket.length === 0}
            />,
            'basket': <Button
                label={"Оформить заказ"}
                onClick={go('next')}
                disabled={state.basket.length === 0}
            />,
            'contacts': <Button
                label={isSubmitting ? 'Оформляем заказ…' : 'Оплатить'}
                onClick={orderTickets}
                disabled={isSubmitting || !state.contacts.email || !state.contacts.phone || state.isError}
            />,
            'success': null
        };

        return actions[state.modal!];
    };

    const handleOpenBasket = () => {
        latestScheduleRequest.current += 1;
        dispatch({ type: 'openModal', payload: 'basket' });
    };
    const handleOpenFilm = async () => {
        if (!state.selectedFilm) return;

        const requestId = ++latestScheduleRequest.current;
        setLoadError('');
        try {
            const items = await api.getFilmSchedule(state.selectedFilm);
            if (requestId === latestScheduleRequest.current) {
                dispatch({ type: 'setSchedule', payload: items });
            }
        } catch {
            if (requestId === latestScheduleRequest.current) {
                setLoadError('Не удалось загрузить сеансы. Попробуйте ещё раз.');
            }
        }
    };

    useEffect(() => {
        let active = true;
        api.getFilms().then(items => {
            if (active) dispatch({ type: 'setFilms', payload: items });
        }).catch(() => {
            if (active) setLoadError('Не удалось загрузить афишу. Обновите страницу.');
        });
        return () => { active = false; };
    }, [api]);

    return {
        state,
        data: {
            preview,
            session,
            basket,
            loadError,
            checkoutMessage: state.modal === 'contacts' ? orderError || state.message : '',
            selectedSeats: state.basket.filter(ticket => ticket.film === session?.film && ticket.session === session?.id)
        },
        handlers: {
            setSelectedFilm,
            selectSession,
            selectPlace,
            removeTicket,
            closeModal,
            setContacts,
            handleOpenBasket,
            handleOpenFilm,
            getAction,
            go
        }
    };
}
