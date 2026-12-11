import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { CURRENT_USER, INITIAL_POSTS } from '../data/mockData';
import type { MarketOrder, MarketProduct, NewPostInput, Post, ProductSize } from '../types/trackback';
import { sanitizeImageSrc } from '../utils/sanitizeImageSrc';

interface TrackbackState {
  posts: Post[];
  isCreatePostOpen: boolean;
  toastMessage: string | null;
  orders: MarketOrder[];
}

type TrackbackAction =
  | { type: 'OPEN_CREATE_POST' }
  | { type: 'CLOSE_CREATE_POST' }
  | { type: 'ADD_POST'; payload: Post }
  | { type: 'TOGGLE_CHARGE'; payload: string }
  | { type: 'TOGGLE_BOOKMARK'; payload: string }
  | { type: 'ADD_COMMENT'; payload: { postId: string; content: string } }
  | { type: 'PLACE_ORDER'; payload: MarketOrder }
  | { type: 'SET_TOAST'; payload: string | null };

function trackbackReducer(state: TrackbackState, action: TrackbackAction): TrackbackState {
  switch (action.type) {
    case 'OPEN_CREATE_POST':
      return { ...state, isCreatePostOpen: true };
    case 'CLOSE_CREATE_POST':
      return { ...state, isCreatePostOpen: false };
    case 'ADD_POST':
      return {
        ...state,
        posts: [action.payload, ...state.posts],
        isCreatePostOpen: false,
      };
    case 'TOGGLE_CHARGE':
      return {
        ...state,
        posts: state.posts.map((post) =>
          post.id === action.payload
            ? {
                ...post,
                isCharged: !post.isCharged,
                charges: post.isCharged ? Math.max(0, post.charges - 1) : post.charges + 1,
              }
            : post,
        ),
      };
    case 'TOGGLE_BOOKMARK':
      return {
        ...state,
        posts: state.posts.map((post) =>
          post.id === action.payload ? { ...post, isBookmarked: !post.isBookmarked } : post,
        ),
      };
    case 'ADD_COMMENT':
      return {
        ...state,
        posts: state.posts.map((post) =>
          post.id === action.payload.postId
            ? {
                ...post,
                comments: [
                  ...post.comments,
                  {
                    id: `comment-${Date.now()}`,
                    author: CURRENT_USER.username,
                    avatar: CURRENT_USER.avatar,
                    content: action.payload.content,
                    createdAt: 'Ahora mismo',
                  },
                ],
              }
            : post,
        ),
      };
    case 'PLACE_ORDER':
      return {
        ...state,
        orders: [action.payload, ...state.orders],
      };
    case 'SET_TOAST':
      return { ...state, toastMessage: action.payload };
    default:
      return state;
  }
}

interface TrackbackContextValue {
  posts: Post[];
  isCreatePostOpen: boolean;
  toastMessage: string | null;
  orders: MarketOrder[];
  openCreatePost: () => void;
  closeCreatePost: () => void;
  createPost: (input: NewPostInput) => void;
  toggleCharge: (postId: string) => void;
  toggleBookmark: (postId: string) => void;
  addComment: (postId: string, content: string) => void;
  purchaseProduct: (product: MarketProduct, size: ProductSize) => MarketOrder;
  showToast: (message: string) => void;
}

const TrackbackContext = createContext<TrackbackContextValue | undefined>(undefined);

export function TrackbackProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(trackbackReducer, {
    posts: INITIAL_POSTS,
    isCreatePostOpen: false,
    toastMessage: null,
    orders: [],
  });

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    dispatch({ type: 'SET_TOAST', payload: message });
    toastTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'SET_TOAST', payload: null });
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const openCreatePost = useCallback(() => {
    dispatch({ type: 'OPEN_CREATE_POST' });
  }, []);

  const closeCreatePost = useCallback(() => {
    dispatch({ type: 'CLOSE_CREATE_POST' });
  }, []);

  const createPost = useCallback(
    (input: NewPostInput) => {
      const safeImage = sanitizeImageSrc(input.image);
      const trimmedSubtitle = input.subtitle.trim();
      const newPost: Post = {
        id: `post-${Date.now()}`,
        author: CURRENT_USER.username,
        handle: CURRENT_USER.handle,
        avatar: CURRENT_USER.avatar,
        subtitle: trimmedSubtitle,
        body: input.body.trim(),
        footnote: input.footnote?.trim() || undefined,
        image: safeImage,
        imageAlt: safeImage ? `Imagen de ${trimmedSubtitle}` : undefined,
        isNewNotice: input.isNewNotice,
        noticeCategory: input.isNewNotice ? input.noticeCategory ?? 'Albums' : undefined,
        charges: 1,
        isCharged: true,
        isBookmarked: false,
        comments: [],
        createdAt: 'Ahora mismo',
      };
      dispatch({ type: 'ADD_POST', payload: newPost });
      showToast(input.isNewNotice ? 'New Notice publicado en Home y News' : 'Post publicado en el feed');
    },
    [showToast],
  );

  const toggleCharge = useCallback((postId: string) => {
    dispatch({ type: 'TOGGLE_CHARGE', payload: postId });
  }, []);

  const toggleBookmark = useCallback(
    (postId: string) => {
      dispatch({ type: 'TOGGLE_BOOKMARK', payload: postId });
      showToast('Guardados actualizados');
    },
    [showToast],
  );

  const addComment = useCallback(
    (postId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      dispatch({ type: 'ADD_COMMENT', payload: { postId, content: trimmed } });
      showToast('Comentario agregado');
    },
    [showToast],
  );

  const purchaseProduct = useCallback(
    (product: MarketProduct, size: ProductSize) => {
      const order: MarketOrder = {
        id: `ord-${Date.now()}`,
        productId: product.id,
        productTitle: product.title,
        size,
        priceLabel: product.priceLabel,
        createdAt: 'Ahora mismo',
      };
      dispatch({ type: 'PLACE_ORDER', payload: order });
      showToast(`Pedido confirmado: ${product.title} (Talla ${size})`);
      return order;
    },
    [showToast],
  );

  const value = useMemo<TrackbackContextValue>(
    () => ({
      posts: state.posts,
      isCreatePostOpen: state.isCreatePostOpen,
      toastMessage: state.toastMessage,
      orders: state.orders,
      openCreatePost,
      closeCreatePost,
      createPost,
      toggleCharge,
      toggleBookmark,
      addComment,
      purchaseProduct,
      showToast,
    }),
    [
      state.posts,
      state.isCreatePostOpen,
      state.toastMessage,
      state.orders,
      openCreatePost,
      closeCreatePost,
      createPost,
      toggleCharge,
      toggleBookmark,
      addComment,
      purchaseProduct,
      showToast,
    ],
  );

  return <TrackbackContext.Provider value={value}>{children}</TrackbackContext.Provider>;
}

export function useTrackback(): TrackbackContextValue {
  const ctx = useContext(TrackbackContext);
  if (!ctx) {
    throw new Error('useTrackback must be used within TrackbackProvider');
  }
  return ctx;
}
