import {configureStore} from '@reduxjs/toolkit';

import authReducer from './slices/authSlice';

import labourerReducer from './slices/labourerSlice';
import labourBookingReducer from './slices/labourBookingSlice';

import machineryReducer from './slices/machinerySlice';
import machineryBookingReducer from './slices/machineryBookingSlice';

// Delivery (drivers + shipments)
import deliveryReducer from './slices/deliverySlice';

import doctorReducer from './slices/doctorSlice';
import doctorConsultationReducer from './slices/doctorConsultationSlice';

import articleReducer from './slices/articleSlice';
import mandiReducer from './slices/mandiSlice';

// Agri products shop (cart)
import agriCartReducer from './slices/agriCartSlice';

// Nursery
import nurseryReducer from './slices/nurserySlice';
import nurseryCartReducer from './slices/nurseryCartSlice';
import nurseryOrderReducer from './slices/nurseryOrderSlice';
import farmFieldReducer from './slices/farmFieldSlice';
// import cropMonitoringReducer from './slices/cropMonitoringSlice';
import cropReducer from './slices/cropSlice';
import satelliteReducer from './slices/satelliteSlice';
import weatherReducer from './slices/weatherSlice';
import advisoryReducer from './slices/advisorySlice';

// Marketplace
import marketReducer from './slices/marketSlice';
import marketDealReducer from './slices/marketDealSlice';

// Dairy shop (cart + the user's own seller profile)
import dairyReducer from './slices/dairySlice';

// AI Guru assistant
import aiGuruReducer from './slices/aiGuruSlice';

// Community (posts, reels, follows)
import communityReducer from './slices/communitySlice';

const store = configureStore({
  reducer: {
    auth: authReducer,

    labourer: labourerReducer,
    labourBooking: labourBookingReducer,

    machinery: machineryReducer,
    machineryBooking: machineryBookingReducer,

    delivery: deliveryReducer,

    doctor: doctorReducer,
    doctorConsultation: doctorConsultationReducer,

    articles: articleReducer,
    farmField: farmFieldReducer,
      satellite: satelliteReducer,
          weather: weatherReducer,
              crop: cropReducer,
    advisory: advisoryReducer,

    mandi: mandiReducer,

    agriCart: agriCartReducer,

    // =========================================
    // NURSERY
    // =========================================

    nursery: nurseryReducer,
    nurseryCart: nurseryCartReducer,
    nurseryOrder: nurseryOrderReducer,

    // =========================================
    // MARKETPLACE
    // =========================================

    market: marketReducer,
    marketDeal: marketDealReducer,

    // =========================================
    // DAIRY
    // =========================================

    dairy: dairyReducer,

    // =========================================
    // AI GURU
    // =========================================

    aiGuru: aiGuruReducer,

    // =========================================
    // COMMUNITY
    // =========================================

    community: communityReducer,
  },

  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: true,
    }),
});

export default store;