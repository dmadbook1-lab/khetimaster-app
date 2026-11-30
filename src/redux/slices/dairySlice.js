import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import {
  addDairyCartApi,
  getDairyCartApi,
  getMyDairySellerApi,
  placeDairyOrderApi,
  registerDairySellerApi,
  removeDairyCartApi,
  setDairyShopOpenApi,
  updateDairyCartApi,
  updateDairySellerApi,
} from '../../api/dairyApi';
import { toDairyFailure } from '../../utils/dairyFormat';

/*
 * The cart and the user's own seller profile are shared by many screens,
 * so they live here. Lists and detail pages load their own data.
 *
 * A rejected thunk gives {message, code, params}; show it with
 * dairyErrorText().
 */
const thunk = (name, call) =>
  createAsyncThunk(`dairy/${name}`, async (arg, { rejectWithValue }) => {
    try {
      return await call(arg);
    } catch (error) {
      return rejectWithValue(toDairyFailure(error));
    }
  });

export const fetchDairyCart = thunk('fetchCart', () => getDairyCartApi());
export const addToDairyCart = thunk('addToCart', ({ productId, quantity }) =>
  addDairyCartApi(productId, quantity),
);
export const setDairyCartQuantity = thunk('setQuantity', ({ productId, quantity }) =>
  updateDairyCartApi(productId, quantity),
);
export const removeFromDairyCart = thunk('removeFromCart', productId =>
  removeDairyCartApi(productId),
);
export const placeDairyOrder = thunk('placeOrder', body => placeDairyOrderApi(body));

export const fetchMyDairySeller = thunk('fetchSeller', () => getMyDairySellerApi());
export const registerDairySeller = thunk('registerSeller', body =>
  registerDairySellerApi(body),
);
export const updateDairySeller = thunk('updateSeller', body => updateDairySellerApi(body));
export const setDairyShopOpen = thunk('setOpen', isOpen => setDairyShopOpenApi(isOpen));

const EMPTY_CART = { sellers: [], itemCount: 0, subtotal: 0 };

const initialState = {
  cart: EMPTY_CART,
  cartLoading: false,
  cartError: null,
  // product id of the cart line being changed
  cartBusy: null,
  placing: false,

  seller: null,
  sellerStats: null,
  sellerLoaded: false,
  sellerLoading: false,
  sellerError: null,
  saving: false,
};

const dairySlice = createSlice({
  name: 'dairy',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchDairyCart.pending, state => {
        state.cartLoading = true;
        state.cartError = null;
      })
      .addCase(fetchDairyCart.fulfilled, (state, action) => {
        state.cartLoading = false;
        state.cart = action.payload.cart;
      })
      .addCase(fetchDairyCart.rejected, (state, action) => {
        state.cartLoading = false;
        state.cartError = action.payload;
      });

    for (const change of [addToDairyCart, setDairyCartQuantity, removeFromDairyCart]) {
      builder
        .addCase(change.pending, (state, action) => {
          state.cartBusy = action.meta.arg?.productId || action.meta.arg;
        })
        .addCase(change.fulfilled, (state, action) => {
          state.cartBusy = null;
          state.cart = action.payload.cart;
        })
        .addCase(change.rejected, state => {
          state.cartBusy = null;
        });
    }

    builder
      .addCase(placeDairyOrder.pending, state => {
        state.placing = true;
      })
      .addCase(placeDairyOrder.fulfilled, state => {
        state.placing = false;
        state.cart = EMPTY_CART;
      })
      .addCase(placeDairyOrder.rejected, state => {
        state.placing = false;
      });

    builder
      .addCase(fetchMyDairySeller.pending, state => {
        state.sellerLoading = true;
        state.sellerError = null;
      })
      .addCase(fetchMyDairySeller.fulfilled, (state, action) => {
        state.sellerLoading = false;
        state.sellerLoaded = true;
        state.seller = action.payload.seller;
        state.sellerStats = action.payload.stats;
      })
      .addCase(fetchMyDairySeller.rejected, (state, action) => {
        state.sellerLoading = false;
        state.sellerError = action.payload;
      });

    for (const save of [registerDairySeller, updateDairySeller, setDairyShopOpen]) {
      builder
        .addCase(save.pending, state => {
          state.saving = true;
        })
        .addCase(save.fulfilled, (state, action) => {
          state.saving = false;
          state.sellerLoaded = true;
          state.seller = action.payload.seller;
          if (action.payload.stats) state.sellerStats = action.payload.stats;
        })
        .addCase(save.rejected, state => {
          state.saving = false;
        });
    }

    // the next person on this phone must not see this user's cart or shop
    // (matchers must come after every addCase)
    builder.addMatcher(
      action =>
        action.type === 'auth/logout/fulfilled' ||
        action.type === 'auth/logout/rejected',
      () => initialState,
    );
  },
});

export default dairySlice.reducer;
