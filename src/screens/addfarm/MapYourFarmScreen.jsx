import { useTranslation } from 'react-i18next';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
  ActivityIndicator,
} from 'react-native';

import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useSelector} from 'react-redux';

import {WebView} from 'react-native-webview';

import LinearGradient from 'react-native-linear-gradient';

import {
  ArrowLeft,
  Check,
  RotateCcw,
  LocateFixed,
  Layers,
  CircleHelp,
  Plus,
  X,
  MapPin,
  Ruler,
  Maximize2,
  Trash2,
  Save,
} from 'lucide-react-native';

import {useLocation} from '../../context/LocationContext';

import PlaceSearchBar from '../../components/addfarm/PlaceSearchBar';
import {
  FarmMapGuideCard,
  FarmMapHint,
} from '../../components/addfarm/FarmMapGuide';

import {
  selectFarmFields,
  selectFarmFieldsLoading,
} from '../../redux/slices/farmFieldSlice';

const {width, height} = Dimensions.get('window');

const GREEN = '#159447';
const DARK_GREEN = '#075A53';
const DARK = '#111827';
const YELLOW = '#FCC21B';

const isSmall = width < 360;
const isShort = height < 700;

const rf = size => {
  const scale = width / 390;

  return Math.max(
    size - 3,
    Math.min(
      size * scale,
      size + 2,
    ),
  );
};

const MIN_POINTS = 3;

export default function MapYourFarmScreen({
  navigation,
}) {
  const { t } = useTranslation();
  const webRef = useRef(null);

  // Stops a late GPS update pulling the map away from a searched place.
  const searchedRef = useRef(false);

  const drawerAnim = useRef(
    new Animated.Value(height),
  ).current;

  const {
    location,
    loading: locationLoading,
    error: locationError,
    refreshLocation,
  } = useLocation();

  const [points, setPoints] = useState([]);

  const [area, setArea] = useState(0);

  const [perimeter, setPerimeter] = useState(0);

  const insets = useSafeAreaInsets();

  // Instructions are only for people who haven't added a farm yet.
  const farms = useSelector(selectFarmFields);
  const farmsLoading = useSelector(selectFarmFieldsLoading);
  const isFirstFarm = !farmsLoading && farms.length === 0;

  // null = automatic; true / false = opened or closed by the user.
  const [guideChoice, setGuideChoice] = useState(null);

  const [drawerVisible, setDrawerVisible] =
    useState(false);

  const [mapReady, setMapReady] =
    useState(false);

  const [drawing, setDrawing] =
    useState(false);

  const html = useMemo(
    () => createLeafletHtml(),
    [],
  );

  /*
   * ------------------------------------------------
   * LOCATION -> MAP
   * ------------------------------------------------
   */

  useEffect(() => {
    if (
      !mapReady ||
      !Number.isFinite(
        Number(location?.latitude),
      ) ||
      !Number.isFinite(
        Number(location?.longitude),
      )
    ) {
      return;
    }

    sendLocationToMap(
      Number(location.latitude),
      Number(location.longitude),
      Number(location.accuracy || 30),
      !searchedRef.current,
    );
  }, [
    mapReady,
    location?.latitude,
    location?.longitude,
    location?.accuracy,
  ]);

  /*
   * ------------------------------------------------
   * SEND COMMAND TO WEBVIEW
   * ------------------------------------------------
   */

  const sendToMap = useCallback(action => {
    if (!webRef.current) {
      return;
    }

    webRef.current.postMessage(
      JSON.stringify({
        action,
      }),
    );
  }, []);

  /*
   * ------------------------------------------------
   * LOCATION COMMAND
   * ------------------------------------------------
   */

  const sendLocationToMap = useCallback(
    (
      latitude,
      longitude,
      accuracy,
      center = true,
    ) => {
      if (!webRef.current) {
        return;
      }

      const lat = Number(latitude);
      const lng = Number(longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        return;
      }

      webRef.current.postMessage(
        JSON.stringify({
          action: 'setUserLocation',

          latitude: lat,

          longitude: lng,

          accuracy:
            Number.isFinite(
              Number(accuracy),
            )
              ? Number(accuracy)
              : 30,

          center,
        }),
      );
    },
    [],
  );

  /*
   * ------------------------------------------------
   * ADDRESS SEARCH
   * ------------------------------------------------
   */

  const handleSelectPlace = useCallback(place => {
    searchedRef.current = true;

    webRef.current?.postMessage(
      JSON.stringify({
        action: 'showSearchPlace',
        ...place,
      }),
    );
  }, []);

  /*
   * ------------------------------------------------
   * CURRENT LOCATION
   * ------------------------------------------------
   */

  const handleLocate = useCallback(
    async () => {
      if (
        Number.isFinite(
          Number(location?.latitude),
        ) &&
        Number.isFinite(
          Number(location?.longitude),
        )
      ) {
        sendLocationToMap(
          location.latitude,
          location.longitude,
          location.accuracy,
          true,
        );

        return;
      }

      try {
        const refreshed =
          await refreshLocation();

        if (
          refreshed &&
          Number.isFinite(
            Number(refreshed.latitude),
          ) &&
          Number.isFinite(
            Number(refreshed.longitude),
          )
        ) {
          sendLocationToMap(
            refreshed.latitude,
            refreshed.longitude,
            refreshed.accuracy,
            true,
          );
        }
      } catch (error) {
        console.log(
          '[FarmMap] Location error:',
          error,
        );
      }
    },
    [
      location,
      refreshLocation,
      sendLocationToMap,
    ],
  );

  /*
   * ------------------------------------------------
   * WEBVIEW MESSAGE
   * ------------------------------------------------
   */

  const onMessage = useCallback(
    event => {
      try {
        const data = JSON.parse(
          event.nativeEvent.data,
        );

        /*
         * MAP READY
         */

        if (
          data.type ===
          'MAP_READY'
        ) {
          setMapReady(true);

          if (
            Number.isFinite(
              Number(location?.latitude),
            ) &&
            Number.isFinite(
              Number(location?.longitude),
            )
          ) {
            setTimeout(() => {
              sendLocationToMap(
                location.latitude,
                location.longitude,
                location.accuracy,
                true,
              );
            }, 100);
          }

          return;
        }

        /*
         * DRAWING STARTED
         */

        if (
          data.type ===
          'DRAWING_STARTED'
        ) {
          setDrawing(true);

          return;
        }

        /*
         * DRAWING STOPPED
         */

        if (
          data.type ===
          'DRAWING_STOPPED'
        ) {
          setDrawing(false);

          return;
        }

        /*
         * COORDINATES
         */

        if (
          data.type ===
          'coordinates'
        ) {
          const rawPoints =
            Array.isArray(data.data)
              ? data.data
              : [];

          const normalized =
            rawPoints
              .map(point => {
                if (
                  !Array.isArray(point) ||
                  point.length < 2
                ) {
                  return null;
                }

                const lat =
                  Number(point[0]);

                const lng =
                  Number(point[1]);

                if (
                  !Number.isFinite(lat) ||
                  !Number.isFinite(lng)
                ) {
                  return null;
                }

                return [lat, lng];
              })
              .filter(Boolean);

          setPoints(normalized);

          return;
        }

        /*
         * BOUNDARY UPDATE
         *
         * Current KhetiMaster map sends
         * [lng, lat].
         */

        if (
          data.type ===
          'boundary_update'
        ) {
          const rawPoints =
            Array.isArray(data.points)
              ? data.points
              : [];

          const normalized =
            rawPoints
              .map(point => {
                if (
                  !Array.isArray(point) ||
                  point.length < 2
                ) {
                  return null;
                }

                const lng =
                  Number(point[0]);

                const lat =
                  Number(point[1]);

                if (
                  !Number.isFinite(lat) ||
                  !Number.isFinite(lng)
                ) {
                  return null;
                }

                /*
                 * Store internally as:
                 *
                 * [lat, lng]
                 */

                return [lat, lng];
              })
              .filter(Boolean);

          setPoints(normalized);

          if (normalized.length > 0) {
            setGuideChoice(false);
          }

          setArea(
            Number(
              data.areaHectares || 0,
            ),
          );

          setPerimeter(
            Number(
              data.perimeterMeters || 0,
            ),
          );

          return;
        }
      } catch (error) {
        console.log(
          '[FarmMap] WebView message error:',
          error,
        );
      }
    },
    [
      location,
      sendLocationToMap,
    ],
  );

  /*
   * ------------------------------------------------
   * DRAWING
   * ------------------------------------------------
   */

  // The map ignores taps until this is switched on with the + button.
  // The map replies with DRAWING_STARTED / DRAWING_STOPPED.
  const enableDrawing = () => {
    setGuideChoice(false);

    sendToMap('enableDrawing');
  };

  const disableDrawing = () => {
    sendToMap('disableDrawing');
  };

  const undoPoint = () => {
    sendToMap('undo');
  };

  const clearBoundary = () => {
    setPoints([]);

    setArea(0);

    setPerimeter(0);

    sendToMap(
      'clearAllCoordinates',
    );

    // Back to the starting state: tap + to mark again.
    disableDrawing();
  };

  /*
   * ------------------------------------------------
   * DRAWING STATUS
   * ------------------------------------------------
   */

  const canContinue =
    points.length >= MIN_POINTS;

  const acres =
    Number(area || 0) *
    2.47105;

  const showGuide =
    guideChoice ??
    (isFirstFarm && points.length === 0);

  const hasPoints = points.length > 0;

  const topOffset = insets.top + 10;

  const bottomOffset = insets.bottom + 14;

  // Floating items move up when the action bar is showing.
  const floatingBottom =
    bottomOffset + (hasPoints ? 70 : 0);

  const showAddButton =
    !drawerVisible && !hasPoints && !showGuide;

  const showLocationBanner =
    !location &&
    (locationLoading || Boolean(locationError));

  /*
   * ------------------------------------------------
   * DRAWER
   * ------------------------------------------------
   */

  const openDrawer = () => {
    if (!canContinue) {
      return;
    }

    setDrawerVisible(true);

    Animated.spring(
      drawerAnim,
      {
        toValue: 0,

        friction: 8,

        tension: 70,

        useNativeDriver: true,
      },
    ).start();
  };

  const closeDrawer = () => {
    Animated.timing(
      drawerAnim,
      {
        toValue: height,

        duration: 260,

        useNativeDriver: true,
      },
    ).start(() => {
      setDrawerVisible(false);
    });
  };

  /*
   * ------------------------------------------------
   * BACKEND FORMAT
   *
   * Leaflet:
   * [lng, lat]
   *
   * Backend:
   * {lat, lng}
   * ------------------------------------------------
   */

  const convertPointsForBackend =
    () => {
      return points.map(
        point => ({
          lat: Number(point[0]),

          lng: Number(point[1]),
        }),
      );
    };

  /*
   * ------------------------------------------------
   * CONTINUE TO FARM DETAILS
   * ------------------------------------------------
   */

  const continueToDetails = () => {
    if (!canContinue) {
      return;
    }

    const backendPoints =
      convertPointsForBackend();

    closeDrawer();

    setTimeout(() => {
      navigation.navigate(
        'FarmDetails',
        {
          farmBoundary:
            backendPoints,

          areaHectares:
            Number(
              area.toFixed(4),
            ),

          areaAcres:
            Number(
              acres.toFixed(4),
            ),

          perimeterMeters:
            Number(
              perimeter.toFixed(2),
            ),

          location: location
            ? {
                latitude:
                  Number(
                    location.latitude,
                  ),

                longitude:
                  Number(
                    location.longitude,
                  ),

                accuracy:
                  Number(
                    location.accuracy ||
                      0,
                  ),

                city:
                  location.city ||
                  null,

                district:
                  location.district ||
                  null,

                state:
                  location.state ||
                  null,
              }
            : null,
        },
      );
    }, 280);
  };

  /*
   * ------------------------------------------------
   * RENDER
   * ------------------------------------------------
   */

  return (
    <View
      style={styles.screen}
    >
      <StatusBar
        translucent
        barStyle="light-content"
        backgroundColor="transparent"
      />

      {/* MAP */}

      <View
        style={
          styles.mapContainer
        }
      >
        <WebView
          ref={webRef}
          source={{
            html,
          }}
          style={
            styles.webview
          }
          javaScriptEnabled
          domStorageEnabled
          geolocationEnabled
          originWhitelist={[
            '*',
          ]}
          onMessage={
            onMessage
          }
          onLoadEnd={() => {
            setTimeout(() => {
              setMapReady(true);
            }, 300);
          }}
          allowsInlineMediaPlayback
          setSupportMultipleWindows={
            false
          }
          mixedContentMode="always"
          scrollEnabled={false}
          bounces={false}
          showsVerticalScrollIndicator={
            false
          }
          showsHorizontalScrollIndicator={
            false
        }
        />

        {/* LOCATION LOADING */}

        {locationLoading &&
          !location && (
            <View
              style={[
                styles.locationLoading,
                {top: topOffset + 62},
              ]}
            >
              <ActivityIndicator
                size="small"
                color={
                  DARK_GREEN
                }
              />

              <Text
                style={
                  styles.locationLoadingText
                }
              >
                {t('mapYourFarm.findingYourLocation')}
              </Text>
            </View>
          )}

        {/* LOCATION ERROR */}

        {!locationLoading &&
          locationError &&
          !location && (
            <TouchableOpacity
              activeOpacity={
                0.85
              }
              style={[
                styles.locationError,
                {top: topOffset + 62},
              ]}
              onPress={
                handleLocate
              }
            >
              <View
                style={
                  styles.locationErrorIcon
                }
              >
                <LocateFixed
                  size={18}
                  color="#DC2626"
                />
              </View>

              <View
                style={
                  styles.locationErrorContent
                }
              >
                <Text
                  style={
                    styles.locationErrorTitle
                  }
                >
                  {t('mapFarm.location_unavailable')}
                </Text>

                <Text
                  style={
                    styles.locationErrorText
                  }
                >
                  {t('common.tap_to_retry')}
                </Text>
              </View>

              <RotateCcw
                size={18}
                color="#64748B"
              />
            </TouchableOpacity>
          )}

        {/* DARK EDGE behind the status bar icons */}

        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(0,0,0,.45)',
            'rgba(0,0,0,0)',
          ]}
          style={[
            styles.topShade,
            {height: topOffset + 40},
          ]}
        />

        {/* MAP CONTROLS */}

        {!showGuide && (
          <View
            style={[
              styles.mapControls,
              {bottom: floatingBottom},
            ]}
          >
            {isFirstFarm && (
              <MapControl
                Icon={CircleHelp}
                label={t('mapFarm.guide_title')}
                onPress={() =>
                  setGuideChoice(true)
                }
              />
            )}

            <MapControl
              Icon={Layers}
              label={t('mapFarm.change_layer')}
              onPress={() =>
                sendToMap(
                  'toggleLayer',
                )
              }
            />

            <MapControl
              Icon={LocateFixed}
              label={t('farmForm.current_location')}
              onPress={
                handleLocate
              }
            />
          </View>
        )}

        {/* LIVE AREA */}

        {!showGuide && points.length >= MIN_POINTS && (
          <View
            style={[
              styles.liveAreaPill,
              {bottom: floatingBottom},
            ]}
          >
            <View
              style={
                styles.liveIcon
              }
            >
              <Maximize2
                size={15}
                color={
                  DARK_GREEN
                }
              />
            </View>

            <View>
              <Text
                style={
                  styles.liveLabel
                }
              >
                {t('mapFarm.field_area')}
              </Text>

              <Text
                style={
                  styles.liveValue
                }
              >
                {t('mapYourFarm.acres', {v1: acres.toFixed(2)})}
              </Text>
            </View>
          </View>
        )}

        {/* FIRST FARM HELP */}

        {isFirstFarm &&
          !showGuide &&
          !showLocationBanner && (
            <FarmMapHint
              drawing={drawing}
              pointCount={points.length}
              minPoints={MIN_POINTS}
              style={{top: topOffset + 62}}
            />
          )}

        {showGuide && (
          <FarmMapGuideCard
            onClose={() =>
              setGuideChoice(false)
            }
            style={{bottom: bottomOffset}}
          />
        )}

        {/* BACK + ADDRESS SEARCH */}

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.backButton,
            {top: topOffset},
          ]}
          onPress={() =>
            navigation.goBack()
          }
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft
            size={22}
            color={DARK_GREEN}
            strokeWidth={2.5}
          />
        </TouchableOpacity>

        <PlaceSearchBar
          origin={location}
          onSelectPlace={handleSelectPlace}
          onClear={() =>
            sendToMap(
              'clearSearchPlace',
            )
          }
          onFocus={() =>
            setGuideChoice(false)
          }
          style={[
            styles.searchBar,
            {top: topOffset},
          ]}
        />
      </View>

      {/* ADD FARM (+), or cancel while no corner is marked yet */}

      {showAddButton && (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.addButton,
            drawing && styles.addButtonCancel,
            {bottom: bottomOffset},
          ]}
          onPress={
            drawing
              ? disableDrawing
              : enableDrawing
          }
          accessibilityRole="button"
          accessibilityLabel={t(
            drawing
              ? 'mapFarm.stop_marking'
              : 'mapFarm.start_marking',
          )}
        >
          {drawing ? (
            <X
              size={28}
              color={DARK_GREEN}
              strokeWidth={2.8}
            />
          ) : (
            <Plus
              size={32}
              color="#FFFFFF"
              strokeWidth={2.8}
            />
          )}
        </TouchableOpacity>
      )}

      {/* BOTTOM DRAWING BAR */}

      {!drawerVisible && hasPoints && !showGuide && (
        <View
          style={[
            styles.bottomBar,
            {bottom: bottomOffset},
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            style={
              styles.undoButton
            }
            onPress={
              undoPoint
            }
            disabled={
              points.length === 0
            }
          >
            <RotateCcw
              size={20}
              color={
                points.length
                  ? DARK_GREEN
                  : '#CBD5E1'
              }
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={
              !canContinue
            }
            style={
              styles.continueWrapper
            }
            onPress={
              openDrawer
            }
          >
            <LinearGradient
              colors={
                canContinue
                  ? [
                      '#075A53',
                      '#159447',
                    ]
                  : [
                      '#B8C1C9',
                      '#D3D8DD',
                    ]
              }
              start={{
                x: 0,
                y: 0,
              }}
              end={{
                x: 1,
                y: 0,
              }}
              style={
                styles.continueButton
              }
            >
              <Ruler
                size={20}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.continueText
                }
              >
                {canContinue
                  ? t('mapFarm.review_boundary')
                  : t(
                      MIN_POINTS - points.length === 1
                        ? 'mapFarm.mark_more_one'
                        : 'mapFarm.mark_more',
                      {n: MIN_POINTS - points.length},
                    )}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={
              styles.clearButton
            }
            onPress={
              clearBoundary
            }
            disabled={
              points.length === 0
            }
          >
            <Trash2
              size={19}
              color={
                points.length
                  ? '#DC2626'
                  : '#CBD5E1'
              }
            />
          </TouchableOpacity>
        </View>
      )}

      {/* REVIEW DRAWER */}

      {drawerVisible && (
        <View
          style={
            styles.drawerOverlay
          }
        >
          <TouchableOpacity
            activeOpacity={1}
            style={
              styles.drawerBackdrop
            }
            onPress={
              closeDrawer
            }
          />

          <Animated.View
            style={[
              styles.summarySheet,
              {paddingBottom: insets.bottom + 20},
              {
                transform: [
                  {
                    translateY:
                      drawerAnim,
                  },
                ],
              },
            ]}
          >
            <View
              style={
                styles.sheetHandle
              }
            />

            <View
              style={
                styles.sheetHeader
              }
            >
              <View>
                <Text
                  style={
                    styles.sheetEyebrow
                  }
                >
                  {t('mapFarm.field_boundary')}
                </Text>

                <Text
                  style={
                    styles.sheetTitle
                  }
                >
                  {t('mapFarm.looks_good')}
                </Text>
              </View>

              <View
                style={
                  styles.successCircle
                }
              >
                <Check
                  size={20}
                  color="#FFFFFF"
                  strokeWidth={3}
                />
              </View>
            </View>

            {/* STATS */}

            <View
              style={
                styles.statsRow
              }
            >
              <StatCard
                icon="area"
                label={t('mapFarm.area_caps')}
                value={
                  acres.toFixed(2)
                }
                unit={t('units.acres')}
              />

              <StatCard
                icon="points"
                label={t('mapFarm.points_caps')}
                value={String(
                  points.length,
                )}
                unit={t('mapFarm.boundary_unit')}
              />

              <StatCard
                icon="distance"
                label={t('mapFarm.perimeter_caps')}
                value={String(
                  Math.round(
                    perimeter,
                  ),
                )}
                unit={t('mapFarm.meters')}
              />
            </View>

            {/* STATUS */}

            <View
              style={
                styles.boundaryStatus
              }
            >
              <View
                style={
                  styles.statusIcon
                }
              >
                <Check
                  size={15}
                  color={
                    DARK_GREEN
                  }
                  strokeWidth={3}
                />
              </View>

              <View
                style={
                  styles.statusTextWrap
                }
              >
                <Text
                  style={
                    styles.statusTitle
                  }
                >
                  {t('mapFarm.boundary_completed')}
                </Text>

                <Text
                  style={
                    styles.statusSubtitle
                  }
                >
                  {t('mapFarm.can_edit_last')}
                </Text>
              </View>
            </View>

            {/* UNDO */}

            <TouchableOpacity
              activeOpacity={0.8}
              style={
                styles.editButton
              }
              onPress={() => {
                closeDrawer();

                setTimeout(() => {
                  undoPoint();
                }, 280);
              }}
            >
              <RotateCcw
                size={19}
                color={DARK_GREEN}
              />

              <Text
                style={
                  styles.editText
                }
              >
                {t('mapFarm.undo_last')}
              </Text>
            </TouchableOpacity>

            {/* CONTINUE */}

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={
                continueToDetails
              }
            >
              <LinearGradient
                colors={[
                  '#075A53',
                  '#159447',
                ]}
                start={{
                  x: 0,
                  y: 0,
                }}
                end={{
                  x: 1,
                  y: 0,
                }}
                style={
                  styles.nextButton
                }
              >
                <Text
                  style={
                    styles.nextButtonText
                  }
                >
                  {t('mapFarm.continue_details')}
                </Text>

                <Check
                  size={21}
                  color="#FFFFFF"
                  strokeWidth={3}
                />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

/*
 * ==================================================
 * MAP CONTROL
 * ==================================================
 */

function MapControl({
  Icon,
  label,
  onPress,
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={
        styles.mapControl
      }
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon
        size={20}
        color={DARK_GREEN}
        strokeWidth={2.4}
      />
    </TouchableOpacity>
  );
}

/*
 * ==================================================
 * STAT CARD
 * ==================================================
 */

function StatCard({
  label,
  value,
  unit,
  icon,
}) {
  return (
    <View
      style={
        styles.statCard
      }
    >
      <View
        style={
          styles.statIcon
        }
      >
        {icon === 'area' ? (
          <Maximize2
            size={15}
            color={
              DARK_GREEN
            }
          />
        ) : icon === 'points' ? (
          <MapPin
            size={15}
            color={
              DARK_GREEN
            }
          />
        ) : (
          <Ruler
            size={15}
            color={
              DARK_GREEN
            }
          />
        )}
      </View>

      <Text
        style={
          styles.statLabel
        }
      >
        {label}
      </Text>

      <Text
        style={
          styles.statValue
        }
      >
        {value}
      </Text>

      <Text
        style={
          styles.statUnit
        }
      >
        {unit}
      </Text>
    </View>
  );
}

/*
 * ==================================================
 * LEAFLET HTML
 *
 * This is deliberately kept close to the CropGen
 * MapScreen implementation.
 * ==================================================
 */

function createLeafletHtml() {
  return `
<!DOCTYPE html>
<html>

<head>

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, maximum-scale=1.0"
/>

<link
  rel="stylesheet"
  href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
/>

<style>

html,
body,
#map {
  height:100%;
  width:100%;
  margin:0;
  padding:0;
}

body {
  overflow:hidden;
}

.leaflet-control-container {
  display:none;
}

/*
 * CropGen-style yellow point.
 */

.point-marker {

  width:20px;

  height:20px;

  background:#FCC21B;

  border:3px solid #FFFFFF;

  border-radius:50%;

  box-sizing:border-box;

  box-shadow:
    0 2px 8px rgba(0,0,0,.30);

}

/*
 * User location.
 */

.user-location-marker {

  width:18px;

  height:18px;

  border-radius:50%;

  background:#2563EB;

  border:3px solid #FFFFFF;

  box-sizing:border-box;

  box-shadow:
    0 2px 8px rgba(37,99,235,.45);

}

</style>

</head>

<body>

<div id="map"></div>

<script
  src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js">
</script>

<script
  src="https://unpkg.com/@turf/turf@6/turf.min.js">
</script>

<script>

let map = null;

let currentLayer = 'satellite';

let isDrawing = false;

let points = [];

let markers = [];

let polygon = null;

let polyline = null;

let userMarker = null;

let userCircle = null;

let searchMarker = null;

/*
 * CropGen uses Google satellite imagery.
 */

const satellite =
  L.tileLayer(
    'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    {
      maxZoom:21,

      subdomains:[
        '0',
        '1',
        '2',
        '3'
      ]
    }
  );

/*
 * Street fallback.
 */

const street =
  L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      maxZoom:21
    }
  );

/*
 * ------------------------------------------
 * SEND TO REACT NATIVE
 * ------------------------------------------
 */

function send(data) {

  if (
    window.ReactNativeWebView
  ) {

    window.ReactNativeWebView.postMessage(
      JSON.stringify(data)
    );

  }

}

/*
 * ------------------------------------------
 * INIT MAP
 * ------------------------------------------
 */

function initMap() {

  map =
    L.map(
      'map',
      {
        zoomControl:false,

        attributionControl:false,

        preferCanvas:true,

        minZoom:3,

        maxZoom:21,

        zoomSnap:0.5,

        zoomDelta:0.5
      }
    ).setView(
      [28.6139,77.209],
      16
    );

  satellite.addTo(
    map
  );

  /*
   * Tap map.
   */

  map.on(
    'click',
    function(e) {

      if (!isDrawing) {
        return;
      }

      addCoordinate(
        e.latlng.lat,
        e.latlng.lng
      );

    }
  );

  setTimeout(
    function() {

      send({
        type:'MAP_READY'
      });

    },
    300
  );
}

/*
 * ------------------------------------------
 * START DRAWING
 * ------------------------------------------
 */

function startDrawing() {

  isDrawing = true;

  points = [];

  /*
   * Remove old point markers.
   */

  markers.forEach(
    marker => {

      try {
        map.removeLayer(
          marker
        );
      } catch(error) {}

    }
  );

  markers = [];

  /*
   * Remove old polygon.
   */

  if (polygon) {

    map.removeLayer(
      polygon
    );

    polygon = null;

  }

  /*
   * Remove old line.
   */

  if (polyline) {

    map.removeLayer(
      polyline
    );

    polyline = null;

  }

  send({
    type:'DRAWING_STARTED'
  });

  calculate();
}

/*
 * ------------------------------------------
 * ADD COORDINATE
 *
 * Internal format:
 *
 * [lng, lat]
 * ------------------------------------------
 */

function addCoordinate(
  lat,
  lng
) {

  if (!isDrawing) {
    return;
  }

  points.push([
    lng,
    lat
  ]);

  const marker =
    L.marker(
      [lat,lng],
      {
        icon:
          L.divIcon(
            {
              className:'',

              html:
                '<div class="point-marker"></div>',

              iconSize:[
                20,
                20
              ],

              iconAnchor:[
                10,
                10
              ]
            }
          )
      }
    ).addTo(map);

  markers.push(
    marker
  );

  drawShape();
}

/*
 * ------------------------------------------
 * DRAW SHAPE
 * ------------------------------------------
 */

function drawShape() {

  if (polygon) {

    map.removeLayer(
      polygon
    );

    polygon = null;

  }

  if (polyline) {

    map.removeLayer(
      polyline
    );

    polyline = null;

  }

  const latLngs =
    points.map(
      p => [
        p[1],
        p[0]
      ]
    );

  /*
   * Less than 3:
   * show connecting line.
   */

  if (
    points.length >= 2 &&
    points.length < 3
  ) {

    polyline =
      L.polyline(
        latLngs,
        {
          color:'#FFFFFF',

          weight:3,

          dashArray:'6,6'
        }
      ).addTo(map);

  }

  /*
   * Polygon.
   */

  if (
    points.length >= 3
  ) {

    polygon =
      L.polygon(
        latLngs,
        {
          color:'#FCC21B',

          weight:3,

          dashArray:'7,6',

          fillColor:'#FCC21B',

          fillOpacity:0.28
        }
      ).addTo(map);

  }

  calculate();
}

/*
 * ------------------------------------------
 * CALCULATE AREA / PERIMETER
 * ------------------------------------------
 */

function calculate() {

  let areaHectares = 0;

  let perimeterMeters = 0;

  if (
    points.length >= 3
  ) {

    const closed = [
      ...points,
      points[0]
    ];

    try {

      const polygonFeature =
        turf.polygon([
          closed
        ]);

      areaHectares =
        turf.area(
          polygonFeature
        ) / 10000;

      const lineFeature =
        turf.lineString(
          closed
        );

      perimeterMeters =
        turf.length(
          lineFeature,
          {
            units:'kilometers'
          }
        ) * 1000;

    } catch(error) {

      console.log(
        'Turf calculation error',
        error
      );

    }

  }

  send({
    type:'boundary_update',

    points,

    areaHectares,

    perimeterMeters
  });
}

/*
 * ------------------------------------------
 * UNDO
 * ------------------------------------------
 */

function undo() {

  if (
    !points.length
  ) {
    return;
  }

  points.pop();

  const lastMarker =
    markers.pop();

  if (lastMarker) {

    try {

      map.removeLayer(
        lastMarker
      );

    } catch(error) {}

  }

  drawShape();
}

/*
 * ------------------------------------------
 * CLEAR
 * ------------------------------------------
 */

function clearAllCoordinates() {

  points = [];

  markers.forEach(
    marker => {

      try {

        map.removeLayer(
          marker
        );

      } catch(error) {}

    }
  );

  markers = [];

  if (polygon) {

    map.removeLayer(
      polygon
    );

    polygon = null;

  }

  if (polyline) {

    map.removeLayer(
      polyline
    );

    polyline = null;

  }

  calculate();
}

/*
 * ------------------------------------------
 * LOCATION
 * ------------------------------------------
 */

function setUserLocation(
  latitude,
  longitude,
  accuracy,
  center
) {

  latitude =
    Number(latitude);

  longitude =
    Number(longitude);

  accuracy =
    Number(accuracy);

  if (
    !Number.isFinite(
      latitude
    ) ||
    !Number.isFinite(
      longitude
    )
  ) {
    return;
  }

  /*
   * Remove previous marker.
   */

  if (userMarker) {

    try {

      map.removeLayer(
        userMarker
      );

    } catch(error) {}

  }

  /*
   * Remove previous circle.
   */

  if (userCircle) {

    try {

      map.removeLayer(
        userCircle
      );

    } catch(error) {}

  }

  /*
   * Accuracy circle.
   */

  userCircle =
    L.circle(
      [
        latitude,
        longitude
      ],
      {
        radius:
          Number.isFinite(
            accuracy
          )
            ? Math.max(
                accuracy,
                10
              )
            : 25,

        color:'#2563EB',

        weight:1,

        fillColor:'#2563EB',

        fillOpacity:0.10
      }
    ).addTo(map);

  /*
   * Blue user marker.
   */

  userMarker =
    L.marker(
      [
        latitude,
        longitude
      ],
      {
        icon:
          L.divIcon(
            {
              className:'',

              html:
                '<div class="user-location-marker"></div>',

              iconSize:[
                18,
                18
              ],

              iconAnchor:[
                9,
                9
              ]
            }
          ),

        zIndexOffset:1000
      }
    ).addTo(map);

  /*
   * Center map.
   */

  if (
    center !== false
  ) {

    map.setView(
      [
        latitude,
        longitude
      ],
      18,
      {
        animate:true
      }
    );

  }
}

/*
 * ------------------------------------------
 * SEARCHED PLACE
 * ------------------------------------------
 */

function clearSearchPlace() {

  if (searchMarker) {
    map.removeLayer(searchMarker);
    searchMarker = null;
  }

}

function showSearchPlace(
  latitude,
  longitude,
  viewport
) {

  latitude = Number(latitude);
  longitude = Number(longitude);

  if (
    !map ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return;
  }

  clearSearchPlace();

  /*
   * Not interactive, so a corner can be
   * marked right where the pin is.
   */

  searchMarker =
    L.circleMarker(
      [latitude, longitude],
      {
        radius:8,
        color:'#FFFFFF',
        weight:3,
        fillColor:'#DC2626',
        fillOpacity:1,
        interactive:false
      }
    ).addTo(map);

  /*
   * Fit large areas (town, district);
   * zoom close for exact spots.
   */

  if (
    viewport &&
    viewport.low &&
    viewport.high
  ) {

    map.fitBounds(
      [
        [viewport.low.latitude, viewport.low.longitude],
        [viewport.high.latitude, viewport.high.longitude]
      ],
      { maxZoom:18 }
    );

  } else {

    map.setView(
      [latitude, longitude],
      18
    );

  }

}

/*
 * ------------------------------------------
 * LAYER
 * ------------------------------------------
 */

function toggleLayer() {

  if (
    currentLayer ===
    'satellite'
  ) {

    map.removeLayer(
      satellite
    );

    street.addTo(
      map
    );

    currentLayer =
      'street';

  } else {

    map.removeLayer(
      street
    );

    satellite.addTo(
      map
    );

    currentLayer =
      'satellite';

  }

}

/*
 * ------------------------------------------
 * ZOOM
 * ------------------------------------------
 */

function zoomInMap() {

  if (map) {
    map.zoomIn();
  }

}

function zoomOutMap() {

  if (map) {
    map.zoomOut();
  }

}

/*
 * ------------------------------------------
 * MESSAGE HANDLER
 * ------------------------------------------
 */

function handleMessage(
  event
) {

  try {

    const data =
      JSON.parse(
        event.data
      );

    if (
      data.action ===
      'startDrawing'
    ) {

      startDrawing();

    }

    if (
      data.action ===
      'enableDrawing'
    ) {

      isDrawing = true;

      send({
        type:'DRAWING_STARTED'
      });

    }

    if (
      data.action ===
      'disableDrawing'
    ) {

      isDrawing = false;

      send({
        type:'DRAWING_STOPPED'
      });

    }

    if (
      data.action ===
      'undo'
    ) {

      undo();

    }

    if (
      data.action ===
      'clearAllCoordinates'
    ) {

      clearAllCoordinates();

    }

    if (
      data.action ===
      'zoomIn'
    ) {

      zoomInMap();

    }

    if (
      data.action ===
      'zoomOut'
    ) {

      zoomOutMap();

    }

    if (
      data.action ===
      'toggleLayer'
    ) {

      toggleLayer();

    }

    if (
      data.action ===
      'showSearchPlace'
    ) {

      showSearchPlace(
        data.latitude,
        data.longitude,
        data.viewport
      );

    }

    if (
      data.action ===
      'clearSearchPlace'
    ) {

      clearSearchPlace();

    }

    if (
      data.action ===
      'setUserLocation'
    ) {

      setUserLocation(
        data.latitude,
        data.longitude,
        data.accuracy,
        data.center
      );

    }

  } catch(error) {

    console.log(
      '[Leaflet]',
      error
    );

  }

}

document.addEventListener(
  'message',
  handleMessage
);

window.addEventListener(
  'message',
  handleMessage
);

initMap();

</script>

</body>

</html>
`;
}

/*
 * ==================================================
 * STYLES
 * ==================================================
 */

const styles =
  StyleSheet.create({

    screen: {
      flex:1,
      backgroundColor:'#1F2937',
    },

    /*
     * TOP BAR
     */

    backButton: {
      position:'absolute',
      left:14,
      width:50,
      height:50,
      borderRadius:16,
      backgroundColor:'#FFFFFF',
      alignItems:'center',
      justifyContent:'center',
      zIndex:20,
      elevation:9,
      shadowColor:'#000',
      shadowOpacity:.12,
      shadowRadius:10,
      shadowOffset:{width:0, height:4},
    },

    searchBar: {
      left:72,
    },

    topShade: {
      position:'absolute',
      top:0,
      left:0,
      right:0,
    },

    /*
     * MAP
     */

    mapContainer: {
      flex:1,

      position:'relative',

      overflow:'hidden',
    },

    webview: {
      flex:1,

      backgroundColor:
        '#DCEFD8',
    },

    /*
     * LOCATION
     */

    locationLoading: {
      position:'absolute',

      alignSelf:'center',

      paddingHorizontal:15,

      height:42,

      borderRadius:22,

      backgroundColor:
        '#FFFFFF',

      flexDirection:'row',

      alignItems:'center',

      gap:9,

      elevation:5,
    },

    locationLoadingText: {
      fontSize:
        rf(12),

      color:'#475569',

      fontWeight:'700',
    },

    locationError: {
      position:'absolute',

      left:14,

      right:14,

      minHeight:64,

      paddingHorizontal:12,

      borderRadius:17,

      backgroundColor:
        '#FFFFFF',

      flexDirection:'row',

      alignItems:'center',

      elevation:7,
    },

    locationErrorIcon: {
      width:40,

      height:40,

      borderRadius:14,

      backgroundColor:
        '#FEF2F2',

      alignItems:'center',

      justifyContent:'center',
    },

    locationErrorContent: {
      flex:1,

      marginLeft:11,
    },

    locationErrorTitle: {
      fontSize:
        rf(13),

      color:DARK,

      fontWeight:'900',
    },

    locationErrorText: {
      marginTop:2,

      fontSize:
        rf(11),

      color:'#94A3B8',

      fontWeight:'600',
    },

    /*
     * TIP
     */

    /*
     * MAP CONTROLS
     */

    mapControls: {
      position:'absolute',
      right:14,
      gap:10,
    },

    mapControl: {
      width:48,
      height:48,
      borderRadius:16,
      backgroundColor:'#FFFFFF',
      alignItems:'center',
      justifyContent:'center',
      elevation:7,
      shadowColor:'#000',
      shadowOpacity:.12,
      shadowRadius:8,
      shadowOffset:{width:0, height:4},
    },

    /*
     * LOCATION PILL
     */

    /*
     * AREA PILL
     */

    liveAreaPill: {
      position:'absolute',

      left:14,

      height:58,

      paddingHorizontal:11,

      paddingRight:15,

      borderRadius:18,

      backgroundColor:
        '#FFFFFF',

      flexDirection:'row',

      alignItems:'center',

      elevation:6,

      shadowColor:'#000',

      shadowOpacity:.08,

      shadowRadius:10,

      shadowOffset:{
        width:0,

        height:4,
      },
    },

    liveIcon: {
      width:36,

      height:36,

      borderRadius:12,

      backgroundColor:
        '#E8F8EE',

      alignItems:'center',

      justifyContent:'center',

      marginRight:9,
    },

    liveLabel: {
      fontSize:
        rf(8.5),

      color:'#94A3B8',

      fontWeight:'900',

      letterSpacing:1,
    },

    liveValue: {
      marginTop:2,

      fontSize:
        rf(13),

      color:DARK,

      fontWeight:'900',
    },

    /*
     * BOTTOM BAR
     */

    bottomBar: {
      position:'absolute',

      left:14,

      right:14,

      flexDirection:'row',

      alignItems:'center',

      gap:9,
    },

    undoButton: {
      width:
        isSmall
          ? 54
          : 58,

      height:
        isSmall
          ? 54
          : 58,

      borderRadius:17,

      backgroundColor:
        '#FFFFFF',

      alignItems:'center',

      justifyContent:'center',

      elevation:7,

      shadowColor:'#000',

      shadowOpacity:.08,

      shadowRadius:8,

      shadowOffset:{
        width:0,

        height:4,
      },
    },

    continueWrapper: {
      flex:1,
    },

    continueButton: {
      height:
        isSmall
          ? 54
          : 58,

      borderRadius:17,

      alignItems:'center',

      justifyContent:'center',

      flexDirection:'row',

      gap:9,
    },

    continueText: {
      fontSize:
        rf(15),

      color:'#FFFFFF',

      fontWeight:'900',
    },

    clearButton: {
      width:
        isSmall
          ? 54
          : 58,

      height:
        isSmall
          ? 54
          : 58,

      borderRadius:17,

      backgroundColor:
        '#FFFFFF',

      alignItems:'center',

      justifyContent:'center',

      elevation:7,

      shadowColor:'#000',

      shadowOpacity:.08,

      shadowRadius:8,

      shadowOffset:{
        width:0,

        height:4,
      },
    },

    /*
     * ADD BUTTON
     */

    addButton: {
      position:'absolute',
      alignSelf:'center',
      width:64,
      height:64,
      borderRadius:32,
      backgroundColor:DARK_GREEN,
      borderWidth:3,
      borderColor:'#FFFFFF',
      alignItems:'center',
      justifyContent:'center',
      elevation:9,
      shadowColor:'#000',
      shadowOpacity:.2,
      shadowRadius:10,
      shadowOffset:{width:0, height:5},
    },

    addButtonCancel: {
      backgroundColor:'#FFFFFF',
      borderColor:DARK_GREEN,
    },

    /*
     * DRAWER
     */

    drawerOverlay: {
      ...StyleSheet.absoluteFillObject,

      justifyContent:
        'flex-end',

      zIndex:20,
    },

    drawerBackdrop: {
      flex:1,

      backgroundColor:
        'rgba(15,23,42,.28)',
    },

    summarySheet: {
      minHeight:
        isShort
          ? height * .49
          : height * .44,

      borderTopLeftRadius:30,

      borderTopRightRadius:30,

      backgroundColor:
        '#FFFFFF',

      paddingHorizontal:
        isSmall
          ? 16
          : 22,

      paddingTop:14,

      paddingBottom:
        Platform.OS === 'ios'
          ? 28
          : 20,
    },

    sheetHandle: {
      alignSelf:'center',

      width:48,

      height:5,

      borderRadius:10,

      backgroundColor:
        '#E2E8F0',

      marginBottom:22,
    },

    sheetHeader: {
      flexDirection:'row',

      alignItems:'center',

      justifyContent:
        'space-between',
    },

    sheetEyebrow: {
      fontSize:
        rf(10),

      color:'#94A3B8',

      fontWeight:'900',

      letterSpacing:1.4,
    },

    sheetTitle: {
      marginTop:4,

      fontSize:
        rf(24),

      color:DARK,

      fontWeight:'900',
    },

    successCircle: {
      width:46,

      height:46,

      borderRadius:23,

      backgroundColor:
        DARK_GREEN,

      alignItems:'center',

      justifyContent:'center',
    },

    /*
     * STATS
     */

    statsRow: {
      marginTop:20,

      flexDirection:'row',

      gap:9,
    },

    statCard: {
      flex:1,

      minHeight:104,

      borderRadius:17,

      backgroundColor:
        '#F8FAFC',

      borderWidth:1,

      borderColor:
        '#EEF2F6',

      padding:11,

      justifyContent:
        'center',
    },

    statIcon: {
      width:29,

      height:29,

      borderRadius:10,

      backgroundColor:
        '#E8F8EE',

      alignItems:'center',

      justifyContent:'center',

      marginBottom:7,
    },

    statLabel: {
      fontSize:
        rf(8.5),

      color:'#94A3B8',

      fontWeight:'900',

      letterSpacing:.8,
    },

    statValue: {
      marginTop:3,

      fontSize:
        rf(17),

      color:DARK,

      fontWeight:'900',
    },

    statUnit: {
      marginTop:1,

      fontSize:
        rf(9),

      color:'#94A3B8',

      fontWeight:'600',
    },

    /*
     * STATUS
     */

    boundaryStatus: {
      marginTop:14,

      minHeight:61,

      borderRadius:16,

      backgroundColor:
        '#EFFBF4',

      flexDirection:'row',

      alignItems:'center',

      paddingHorizontal:13,
    },

    statusIcon: {
      width:35,

      height:35,

      borderRadius:12,

      backgroundColor:
        '#DDF7E7',

      alignItems:'center',

      justifyContent:'center',
    },

    statusTextWrap: {
      flex:1,

      marginLeft:10,
    },

    statusTitle: {
      fontSize:
        rf(12.5),

      color:DARK,

      fontWeight:'900',
    },

    statusSubtitle: {
      marginTop:2,

      fontSize:
        rf(10),

      color:'#64748B',

      fontWeight:'500',
    },

    /*
     * EDIT
     */

    editButton: {
      marginTop:12,

      height:
        isSmall
          ? 52
          : 56,

      borderRadius:15,

      backgroundColor:
        '#F3F4F6',

      alignItems:'center',

      justifyContent:'center',

      flexDirection:'row',

      gap:9,
    },

    editText: {
      fontSize:
        rf(14),

      color:DARK,

      fontWeight:'900',
    },

    /*
     * NEXT
     */

    nextButton: {
      marginTop:10,

      height:
        isSmall
          ? 54
          : 58,

      borderRadius:15,

      alignItems:'center',

      justifyContent:'center',

      flexDirection:'row',

      gap:10,
    },

    nextButtonText: {
      fontSize:
        rf(15.5),

      color:'#FFFFFF',

      fontWeight:'900',
    },
  });