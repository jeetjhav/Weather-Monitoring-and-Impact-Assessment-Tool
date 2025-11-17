// Website/src/Map.jsx
import "./Map.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-easyprint";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import {
  getFlightByCallsign,
  getAirportInfo,
} from "./services/flightVerificationService";
import { getAirportByICAO } from "./services/airportLookupService";
import { getAirportsByDist } from "./services/airportLookupService";
const ALASKA_LAND_POINTS_1_DEGREE = [
  // Southeast Panhandle (55°N-59°N)
  [55, -135], [55, -134], [55, -133], [55, -132], [55, -131], [55, -130],
  [56, -135], [56, -134], [56, -133], [56, -132], [56, -131], [56, -130],
  [57, -137], [57, -136], [57, -135], [57, -134], [57, -133], [57, -132], [57, -131], [57, -130],
  [58, -137], [58, -136], [58, -135], [58, -134], [58, -133], [58, -132], [58, -131], [58, -130],
  [59, -139], [59, -138], [59, -137], [59, -136], [59, -135], [59, -134], [59, -133], [59, -132], [59, -131],
  
  // Southcentral (60°N-61°N)
  [60, -161], [60, -160], [60, -159], [60, -158], [60, -157], [60, -156], [60, -155], [60, -154], [60, -153], 
  [60, -152], [60, -151], [60, -150], [60, -149], [60, -148], [60, -147], [60, -146], [60, -145], [60, -144], 
  [60, -143], [60, -142], [60, -141], [60, -140], [60, -139], [60, -138], [60, -137], [60, -136], [60, -135],
  [61, -162], [61, -161], [61, -160], [61, -159], [61, -158], [61, -157], [61, -156], [61, -155], [61, -154], 
  [61, -153], [61, -152], [61, -151], [61, -150], [61, -149], [61, -148], [61, -147], [61, -146], [61, -145], 
  [61, -144], [61, -143], [61, -142], [61, -141], [61, -140], [61, -139],
  
  // Interior (62°N-66°N)
  [62, -164], [62, -163], [62, -162], [62, -161], [62, -160], [62, -159], [62, -158], [62, -157], [62, -156], 
  [62, -155], [62, -154], [62, -153], [62, -152], [62, -151], [62, -150], [62, -149], [62, -148], [62, -147], 
  [62, -146], [62, -145], [62, -144], [62, -143], [62, -142], [62, -141], [62, -140],
  [63, -165], [63, -164], [63, -163], [63, -162], [63, -161], [63, -160], [63, -159], [63, -158], [63, -157], 
  [63, -156], [63, -155], [63, -154], [63, -153], [63, -152], [63, -151], [63, -150], [63, -149], [63, -148], 
  [63, -147], [63, -146], [63, -145], [63, -144], [63, -143], [63, -142], [63, -141], [63, -140],
  [64, -166], [64, -165], [64, -164], [64, -163], [64, -162], [64, -161], [64, -160], [64, -159], [64, -158], 
  [64, -157], [64, -156], [64, -155], [64, -154], [64, -153], [64, -152], [64, -151], [64, -150], [64, -149], 
  [64, -148], [64, -147], [64, -146], [64, -145], [64, -144], [64, -143], [64, -142], [64, -141],
  [65, -168], [65, -167], [65, -166], [65, -165], [65, -164], [65, -163], [65, -162], [65, -161], [65, -160], 
  [65, -159], [65, -158], [65, -157], [65, -156], [65, -155], [65, -154], [65, -153], [65, -152], [65, -151], 
  [65, -150], [65, -149], [65, -148], [65, -147], [65, -146], [65, -145], [65, -144], [65, -143], [65, -142], [65, -141],
  [66, -168], [66, -167], [66, -166], [66, -165], [66, -164], [66, -163], [66, -162], [66, -161], [66, -160], 
  [66, -159], [66, -158], [66, -157], [66, -156], [66, -155], [66, -154], [66, -153], [66, -152], [66, -151], 
  [66, -150], [66, -149], [66, -148], [66, -147], [66, -146], [66, -145], [66, -144], [66, -143], [66, -142], [66, -141],
  
  // North Slope (67°N-70°N)
  [67, -168], [67, -167], [67, -166], [67, -165], [67, -164], [67, -163], [67, -162], [67, -161], [67, -160], 
  [67, -159], [67, -158], [67, -157], [67, -156], [67, -155], [67, -154], [67, -153], [67, -152], [67, -151], 
  [67, -150], [67, -149], [67, -148], [67, -147], [67, -146], [67, -145], [67, -144], [67, -143], [67, -142], 
  [67, -141], [67, -140],
  [68, -166], [68, -165], [68, -164], [68, -163], [68, -162], [68, -161], [68, -160], [68, -159], [68, -158], 
  [68, -157], [68, -156], [68, -155], [68, -154], [68, -153], [68, -152], [68, -151], [68, -150], [68, -149], 
  [68, -148], [68, -147], [68, -146], [68, -145], [68, -144], [68, -143], [68, -142], [68, -141], [68, -140],
  [69, -164], [69, -163], [69, -162], [69, -161], [69, -160], [69, -159], [69, -158], [69, -157], [69, -156], 
  [69, -155], [69, -154], [69, -153], [69, -152], [69, -151], [69, -150], [69, -149], [69, -148], [69, -147], 
  [69, -146], [69, -145], [69, -144], [69, -143], [69, -142], [69, -141],
  [70, -165], [70, -164], [70, -163], [70, -162], [70, -161], [70, -160], [70, -159], [70, -158], [70, -157], 
  [70, -156], [70, -155], [70, -154], [70, -153], [70, -152], [70, -151], [70, -150], [70, -149], [70, -148], 
  [70, -147], [70, -146], [70, -145], [70, -144], [70, -143], [70, -142], [70, -141], [70, -140]
];

const ALASKA_LAND_POINTS_3_DEGREE = [
  // Southeast Panhandle
  [58,-156], [58, -153], [55, -135], [55, -132], [55, -129],
  [58, -138], [58, -135], [58, -132], [58, -129],
  
  // Southcentral to Interior
  [61, -162], [61, -159], [61, -156], [61, -153], [61, -150], [61, -147], [61, -144], [61, -141], [61, -138],
  [64, -165], [64, -162], [64, -159], [64, -156], [64, -153], [64, -150], [64, -147], [64, -144], [64, -141],
  
  // North Slope
  [67, -168], [67, -165], [67, -162], [67, -159], [67, -156], [67, -153], [67, -150], [67, -147], [67, -144], [67, -141],
  [70, -165], [70, -162], [70, -159], [70, -156], [70, -153], [70, -150], [70, -147], [70, -144], [70, -141]
];
const ALASKA_LAND_POINTS_5_DEGREE = [
  // Row 1: 55°N (Southeast Panhandle)
  [55, -135], [55, -130],
  
  // Row 2: 60°N (Gulf coast to Interior)
  [60,-155], [60, -160], [60, -150], [60, -145], [60, -140], [60, -135], 
  
  // Row 3: 65°N (Interior to Western coast)
  [65, -165], [65, -160], [65, -155], [65, -150], [65, -145],
  
  // Row 4: 70°N (North Slope Arctic coast)
  [70, -165], [70, -160], [70, -155], [70, -150], [70, -145], 
];
const ALASKA_LAND_POINTS_10_DEGREE = [
  [60, -160], [60, -150], [60, -140],
  [70, -160], [70, -150], [70, -140]
];
const US_MAINLAND_LAND_POINTS_1_DEGREE = [
  // 25°N - Southern Florida
  [25, -81], [25, -80],
  
  // 26°N - Florida
  [26, -82], [26, -81], [26, -80],
  
  // 27°N - Florida
  [27, -83], [27, -82], [27, -81], [27, -80],
  
  // 28°N - Florida, Southern tip of Texas
  [28, -99], [28, -98], [28, -97], [28, -83], [28, -82], [28, -81],
  
  // 29°N - TX, LA, FL
  [29, -100], [29, -99], [29, -98], [29, -97], [29, -95], [29, -94], [29, -93], [29, -92], [29, -91], [29, -90], 
  [29, -89], [29, -85], [29, -84], [29, -83], [29, -82], [29, -81],
  
  // 30°N - TX, LA, MS, AL, FL
  [30, -106], [30, -105], [30, -104], [30, -103], [30, -102], [30, -101], [30, -100], [30, -99], [30, -98], 
  [30, -97], [30, -96], [30, -95], [30, -94], [30, -93], [30, -92], [30, -91], [30, -90], [30, -89], [30, -88], 
  [30, -87], [30, -86], [30, -85], [30, -84], [30, -83], [30, -82], [30, -81],
  
  // 31°N - TX, LA, MS, AL, GA
  [31, -107], [31, -106], [31, -105], [31, -104], [31, -103], [31, -102], [31, -101], [31, -100], [31, -99], 
  [31, -98], [31, -97], [31, -96], [31, -95], [31, -94], [31, -93], [31, -92], [31, -91], [31, -90], [31, -89], 
  [31, -88], [31, -87], [31, -86], [31, -85], [31, -84], [31, -83], [31, -82], [31, -81],
  
  // 32°N - CA, AZ, NM, TX, LA, MS, AL, GA, SC
  [32, -117], [32, -116], [32, -115], [32, -114], [32, -109], [32, -108], [32, -107], [32, -106], [32, -105], 
  [32, -104], [32, -103], [32, -102], [32, -101], [32, -100], [32, -99], [32, -98], [32, -97], [32, -96], 
  [32, -95], [32, -94], [32, -93], [32, -92], [32, -91], [32, -90], [32, -89], [32, -88], [32, -87], [32, -86], 
  [32, -85], [32, -84], [32, -83], [32, -82], [32, -81], [32, -80],
  
  // 33°N - CA, AZ, NM, TX, AR, MS, AL, GA, SC, NC
  [33, -118], [33, -117], [33, -116], [33, -115], [33, -114], [33, -112], [33, -111], [33, -110], [33, -109], 
  [33, -108], [33, -107], [33, -106], [33, -105], [33, -104], [33, -103], [33, -102], [33, -101], [33, -100], 
  [33, -99], [33, -98], [33, -97], [33, -96], [33, -95], [33, -94], [33, -93], [33, -92], [33, -91], [33, -90], 
  [33, -89], [33, -88], [33, -87], [33, -86], [33, -85], [33, -84], [33, -83], [33, -82], [33, -81], [33, -80], [33, -79],
  
  // 34°N - CA, AZ, NM, OK, AR, TN, NC, SC
  [34, -120], [34, -119], [34, -118], [34, -117], [34, -116], [34, -115], [34, -114], [34, -112], [34, -111], 
  [34, -110], [34, -109], [34, -108], [34, -107], [34, -106], [34, -105], [34, -104], [34, -103], [34, -102], 
  [34, -101], [34, -100], [34, -99], [34, -98], [34, -97], [34, -96], [34, -95], [34, -94], [34, -93], [34, -92], 
  [34, -91], [34, -90], [34, -89], [34, -88], [34, -87], [34, -86], [34, -85], [34, -84], [34, -83], [34, -82], 
  [34, -81], [34, -80], [34, -79], [34, -78],
  
  // 35°N - CA, NV, AZ, NM, OK, AR, TN, NC
  [35, -121], [35, -120], [35, -119], [35, -118], [35, -117], [35, -116], [35, -115], [35, -114], [35, -113], 
  [35, -112], [35, -111], [35, -110], [35, -109], [35, -108], [35, -107], [35, -106], [35, -105], [35, -104], 
  [35, -103], [35, -102], [35, -101], [35, -100], [35, -99], [35, -98], [35, -97], [35, -96], [35, -95], [35, -94], 
  [35, -93], [35, -92], [35, -91], [35, -90], [35, -89], [35, -88], [35, -87], [35, -86], [35, -85], [35, -84], 
  [35, -83], [35, -82], [35, -81], [35, -80], [35, -79], [35, -78], [35, -77], [35, -76], [35, -75],
  
  // 36°N - CA, NV, AZ, NM, OK, AR, TN, NC, VA
  [36, -122], [36, -121], [36, -120], [36, -119], [36, -118], [36, -117], [36, -116], [36, -115], [36, -114], 
  [36, -113], [36, -112], [36, -111], [36, -110], [36, -109], [36, -108], [36, -107], [36, -106], [36, -105], 
  [36, -104], [36, -103], [36, -102], [36, -101], [36, -100], [36, -99], [36, -98], [36, -97], [36, -96], [36, -95], 
  [36, -94], [36, -93], [36, -92], [36, -91], [36, -90], [36, -89], [36, -88], [36, -87], [36, -86], [36, -85], 
  [36, -84], [36, -83], [36, -82], [36, -81], [36, -80], [36, -79], [36, -78], [36, -77], [36, -76],
  
  // 37°N - CA, NV, UT, CO, KS, MO, IL, KY, WV, VA
  [37, -123], [37, -122], [37, -121], [37, -120], [37, -119], [37, -118], [37, -117], [37, -116], [37, -115], 
  [37, -114], [37, -113], [37, -112], [37, -111], [37, -110], [37, -109], [37, -108], [37, -107], [37, -106], 
  [37, -105], [37, -104], [37, -103], [37, -102], [37, -101], [37, -100], [37, -99], [37, -98], [37, -97], [37, -96], 
  [37, -95], [37, -94], [37, -93], [37, -92], [37, -91], [37, -90], [37, -89], [37, -88], [37, -87], [37, -86], 
  [37, -85], [37, -84], [37, -83], [37, -82], [37, -81], [37, -80], [37, -79], [37, -78], [37, -77], [37, -76],
  
  // 38°N - CA, NV, UT, CO, KS, MO, IL, IN, KY, WV, VA, MD, DE
  [38, -123], [38, -122], [38, -121], [38, -120], [38, -119], [38, -118], [38, -117], [38, -116], [38, -115], 
  [38, -114], [38, -113], [38, -112], [38, -111], [38, -110], [38, -109], [38, -108], [38, -107], [38, -106], 
  [38, -105], [38, -104], [38, -103], [38, -102], [38, -101], [38, -100], [38, -99], [38, -98], [38, -97], [38, -96], 
  [38, -95], [38, -94], [38, -93], [38, -92], [38, -91], [38, -90], [38, -89], [38, -88], [38, -87], [38, -86], 
  [38, -85], [38, -84], [38, -83], [38, -82], [38, -81], [38, -80], [38, -79], [38, -78], [38, -77], [38, -76], [38, -75],
  
  // 39°N - CA, NV, UT, CO, KS, MO, IL, IN, OH, WV, PA, NJ, MD
  [39, -124], [39, -123], [39, -122], [39, -121], [39, -120], [39, -119], [39, -118], [39, -117], [39, -116], 
  [39, -115], [39, -114], [39, -113], [39, -112], [39, -111], [39, -110], [39, -109], [39, -108], [39, -107], 
  [39, -106], [39, -105], [39, -104], [39, -103], [39, -102], [39, -101], [39, -100], [39, -99], [39, -98], [39, -97], 
  [39, -96], [39, -95], [39, -94], [39, -93], [39, -92], [39, -91], [39, -90], [39, -89], [39, -88], [39, -87], 
  [39, -86], [39, -85], [39, -84], [39, -83], [39, -82], [39, -81], [39, -80], [39, -79], [39, -78], [39, -77], 
  [39, -76], [39, -75], [39, -74],
  
  // 40°N - CA, NV, UT, CO, NE, KS, MO, IL, IN, OH, PA, NJ, NY
  [40, -125], [40, -124], [40, -123], [40, -122], [40, -121], [40, -120], [40, -119], [40, -118], [40, -117], 
  [40, -116], [40, -115], [40, -114], [40, -113], [40, -112], [40, -111], [40, -110], [40, -109], [40, -108], 
  [40, -107], [40, -106], [40, -105], [40, -104], [40, -103], [40, -102], [40, -101], [40, -100], [40, -99], [40, -98], 
  [40, -97], [40, -96], [40, -95], [40, -94], [40, -93], [40, -92], [40, -91], [40, -90], [40, -89], [40, -88], 
  [40, -87], [40, -86], [40, -85], [40, -84], [40, -83], [40, -82], [40, -81], [40, -80], [40, -79], [40, -78], 
  [40, -77], [40, -76], [40, -75], [40, -74], [40, -73],
  
  // 41°N - CA, NV, UT, WY, NE, IA, IL, IN, OH, PA, NJ, NY, CT, RI, MA
  [41, -124], [41, -123], [41, -122], [41, -121], [41, -120], [41, -119], [41, -118], [41, -117], [41, -116], 
  [41, -115], [41, -114], [41, -113], [41, -112], [41, -111], [41, -110], [41, -109], [41, -108], [41, -107], 
  [41, -106], [41, -105], [41, -104], [41, -103], [41, -102], [41, -101], [41, -100], [41, -99], [41, -98], [41, -97], 
  [41, -96], [41, -95], [41, -94], [41, -93], [41, -92], [41, -91], [41, -90], [41, -89], [41, -88], [41, -87], 
  [41, -86], [41, -85], [41, -84], [41, -83], [41, -82], [41, -81], [41, -80], [41, -79], [41, -78], [41, -77], 
  [41, -76], [41, -75], [41, -74], [41, -73], [41, -72], [41, -71],
  
  // 42°N - OR, ID, WY, SD, NE, IA, WI, IL, MI, IN, OH, PA, NY, CT, RI, MA
  [42, -125], [42, -124], [42, -123], [42, -122], [42, -121], [42, -120], [42, -119], [42, -118], [42, -117], 
  [42, -116], [42, -115], [42, -114], [42, -113], [42, -112], [42, -111], [42, -110], [42, -109], [42, -108], 
  [42, -107], [42, -106], [42, -105], [42, -104], [42, -103], [42, -102], [42, -101], [42, -100], [42, -99], [42, -98], 
  [42, -97], [42, -96], [42, -95], [42, -94], [42, -93], [42, -92], [42, -91], [42, -90], [42, -89], [42, -88], 
  [42, -87], [42, -86], [42, -85], [42, -84], [42, -83], [42, -82], [42, -81], [42, -80], [42, -79], [42, -78], 
  [42, -77], [42, -76], [42, -75], [42, -74], [42, -73], [42, -72], [42, -71], [42, -70],
  
  // 43°N - OR, ID, WY, SD, MN, WI, MI, NY, VT, NH, MA
  [43, -125], [43, -124], [43, -123], [43, -122], [43, -121], [43, -120], [43, -119], [43, -118], [43, -117], 
  [43, -116], [43, -115], [43, -114], [43, -113], [43, -112], [43, -111], [43, -110], [43, -109], [43, -108], 
  [43, -107], [43, -106], [43, -105], [43, -104], [43, -103], [43, -102], [43, -101], [43, -100], [43, -99], [43, -98], 
  [43, -97], [43, -96], [43, -95], [43, -94], [43, -93], [43, -92], [43, -91], [43, -90], [43, -89], [43, -88], 
  [43, -87], [43, -86], [43, -85], [43, -84], [43, -83], [43, -82], [43, -79], [43, -78], [43, -77], [43, -76], 
  [43, -75], [43, -74], [43, -73], [43, -72], [43, -71], [43, -70],
  
  // 44°N - OR, ID, MT, WY, SD, MN, WI, MI, NY, VT, NH, ME
  [44, -125], [44, -124], [44, -123], [44, -122], [44, -121], [44, -120], [44, -119], [44, -118], [44, -117], 
  [44, -116], [44, -115], [44, -114], [44, -113], [44, -112], [44, -111], [44, -110], [44, -109], [44, -108], 
  [44, -107], [44, -106], [44, -105], [44, -104], [44, -103], [44, -102], [44, -101], [44, -100], [44, -99], [44, -98], 
  [44, -97], [44, -96], [44, -95], [44, -94], [44, -93], [44, -92], [44, -91], [44, -90], [44, -89], [44, -88], 
  [44, -87], [44, -86], [44, -85], [44, -84], [44, -83], [44, -76], [44, -75], [44, -74], [44, -73], [44, -72], 
  [44, -71], [44, -70], [44, -69], [44, -68], [44, -67],
  
  // 45°N - OR, ID, MT, WY, SD, ND, MN, WI, MI, NY, VT, NH, ME
  [45, -125], [45, -124], [45, -123], [45, -122], [45, -121], [45, -120], [45, -119], [45, -118], [45, -117], 
  [45, -116], [45, -115], [45, -114], [45, -113], [45, -112], [45, -111], [45, -110], [45, -109], [45, -108], 
  [45, -107], [45, -106], [45, -105], [45, -104], [45, -103], [45, -102], [45, -101], [45, -100], [45, -99], [45, -98], 
  [45, -97], [45, -96], [45, -95], [45, -94], [45, -93], [45, -92], [45, -91], [45, -90], [45, -89], [45, -88], 
  [45, -87], [45, -86], [45, -85], [45, -84], [45, -83],[45, -76], [45, -75], [45, -74], [45, -73], [45, -72], [45, -71], [45, -70], [45, -69], [45, -68], [45, -67],
  
  // 46°N - WA, ID, MT, ND, MN, WI, MI, NY, VT, NH, ME
  [46, -124], [46, -123], [46, -122], [46, -121], [46, -120], [46, -119], [46, -118], [46, -117], [46, -116], 
  [46, -115], [46, -114], [46, -113], [46, -112], [46, -111], [46, -110], [46, -109], [46, -108], [46, -107], 
  [46, -106], [46, -105], [46, -104], [46, -103], [46, -102], [46, -101], [46, -100], [46, -99], [46, -98], [46, -97], 
  [46, -96], [46, -95], [46, -94], [46, -93], [46, -92], [46, -91], [46, -90], [46, -89], [46, -88], [46, -87], 
  [46, -86], [46, -85], [46, -84], [46, -83], [46, -71], [46, -70], [46, -69], [46, -68], [46, -67],
  
  // 47°N - WA, ID, MT, ND, MN, WI, MI, ME
  [47, -125], [47, -124], [47, -123], [47, -122], [47, -121], [47, -120], [47, -119], [47, -118], [47, -117], 
  [47, -116], [47, -115], [47, -114], [47, -113], [47, -112], [47, -111], [47, -110], [47, -109], [47, -108], 
  [47, -107], [47, -106], [47, -105], [47, -104], [47, -103], [47, -102], [47, -101], [47, -100], [47, -99], [47, -98], 
  [47, -97], [47, -96], [47, -95], [47, -94], [47, -93], [47, -92], [47, -91], [47, -90], [47, -89], [47, -88], 
  [47, -87], [47, -86], [47, -85], [47, -84], [47, -68], [47, -67],
  
  // 48°N - WA, ID, MT, ND, MN, WI, MI, ME
  [48, -125], [48, -124], [48, -123], [48, -122], [48, -121], [48, -120], [48, -119], [48, -118], [48, -117], 
  [48, -116], [48, -115], [48, -114], [48, -113], [48, -112], [48, -111], [48, -110], [48, -109], [48, -108], 
  [48, -107], [48, -106], [48, -105], [48, -104], [48, -103], [48, -102], [48, -101], [48, -100], [48, -99], [48, -98], 
  [48, -97], [48, -96], [48, -95], [48, -94], [48, -93], [48, -92], [48, -91], [48, -90], [48, -89], [48, -88], 
  [48, -87], [48, -86], [48, -85], [48, -84], [48, -67],
  
  // 49°N - WA, MT (border states)
  [49, -125], [49, -124], [49, -123], [49, -122], [49, -121], [49, -120], [49, -119], [49, -118], [49, -117], 
  [49, -116], [49, -115], [49, -114], [49, -113], [49, -112], [49, -111], [49, -110], [49, -109], [49, -108], 
  [49, -107], [49, -106], [49, -105], [49, -104], [49, -103], [49, -102], [49, -101], [49, -100], [49, -99], [49, -98], 
  [49, -97], [49, -96], [49, -95]
];


const US_MAINLAND_LAND_POINTS_3_DEGREE = [
  // 27°N - Southern Florida
  [27, -81],
  
  // 30°N - Southern border
  [30, -105], [30, -102], [30, -99], [30, -96], [30, -93], [30, -90], [30, -87], [30, -84], [30, -81],
  
  // 33°N - Southern states
  [33, -117], [33, -114], [33, -111], [33, -108], [33, -105], [33, -102], [33, -99], [33, -96], [33, -93], 
  [33, -90], [33, -87], [33, -84], [33, -81], [33, -78],
  
  // 36°N - Mid-Southern states
  [36, -120], [36, -117], [36, -114], [36, -111], [36, -108], [36, -105], [36, -102], [36, -99], [36, -96], 
  [36, -93], [36, -90], [36, -87], [36, -84], [36, -81], [36, -78], [36, -75],
  
  // 39°N - Mid states
  [39, -123], [39, -120], [39, -117], [39, -114], [39, -111], [39, -108], [39, -105], [39, -102], [39, -99], 
  [39, -96], [39, -93], [39, -90], [39, -87], [39, -84], [39, -81], [39, -78], [39, -75],
  
  // 42°N - Northern mid states
  [42, -124], [42, -121], [42, -118], [42, -115], [42, -112], [42, -109], [42, -106], [42, -103], [42, -100], 
  [42, -97], [42, -94], [42, -91], [42, -88], [42, -85], [42, -82], [42, -79], [42, -76], [42, -73], [42, -70],
  
  // 45°N - Northern states
  [45, -124], [45, -121], [45, -118], [45, -115], [45, -112], [45, -109], [45, -106], [45, -103], [45, -100], 
  [45, -97], [45, -94], [45, -91], [45, -88], [45, -85], [45, -82], [45, -75], [45, -72], [45, -69],
  
  // 48°N - Border states
  [48, -123], [48, -120], [48, -117], [48, -114], [48, -111], [48, -108], [48, -105], [48, -102], [48, -99], 
  [48, -96], [48, -93], [48, -90], [48, -87], [48, -84]
];

const US_MAINLAND_LAND_POINTS_5_DEGREE = [
  // Row 1: 25 Degree Southern florida
  [25,-80],
  // Row 1: 30°N (Southern border - TX, LA, MS, AL, GA, FL)
  [30, -100], [30, -95], [30, -90], [30, -85], [30, -80],
  
  // Row 2: 35°N (Southern states - CA, AZ, NM, OK, AR, TN, NC, SC)
  [35, -120], [35, -115], [35, -110], [35, -105], [35, -100], [35, -95], [35, -90], [35, -85], [35, -80], [35, -75],
  
  // Row 3: 40°N (Mid-states - CA, NV, UT, CO, KS, MO, IL, IN, OH, PA, NJ, NY)
  [40, -125], [40, -120], [40, -115], [40, -110], [40, -105], [40, -100], [40, -95], [40, -90], [40, -85], [40, -80], [40, -75], [40, -70],
  
  // Row 4: 45°N (Northern states - OR, ID, MT, WY, SD, MN, WI, MI, NY, VT, NH, ME)
  [45, -125], [45, -120], [45, -115], [45, -110], [45, -105], [45, -100], [45, -95], [45, -90], [45, -85], [45, -75], [45, -70]
];
const US_MAINLAND_LAND_POINTS_10_DEGREE = [
  // 30°N row
  [30, -100], [30, -90], [30, -80],
  
  // 40°N row
  [40, -120], [40, -110], [40, -100], [40, -90], [40, -80], [40, -70]
];
const HAWAII_LAND_POINTS_1_DEGREE = [
  [19, -156], [19, -155],
  [20, -157], [20, -156], [20, -155],
  [21, -158], [21, -157], [21, -156],
  [22, -160], [22, -159]
];

const HAWAII_LAND_POINTS_3_DEGREE = [
  [20, -159], [20, -156]
];
const HAWAII_LAND_POINTS_5_DEGREE = [
  // Main Hawaiian Islands cluster around 20°N, -155°W to -160°W
  [20, -160], [20, -155]
];
const HAWAII_LAND_POINTS_10_DEGREE = [
  [20, -155]
];


L.Marker.prototype.options.icon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// ============================================= Global Variables =============================================

// Temperature (°C)
let TEMP_SAFE_MIN = 5;
let TEMP_SAFE_MAX = 36;
let TEMP_MEDIUM_MAX = 41;
let TEMP_HIGH_COLD = -20;
let TEMP_HIGH_HOT = 48;

// Wind speeds (m/s)
let WIND_LOW = 8;
let WIND_MEDIUM = 13;
let WIND_HIGH = 18; // Anything above is highest

// Wind gust (m/s)
let GUST_LOW = 5;
let GUST_MEDIUM = 8;
let GUST_HIGH = 13; // Anything above is highest

// Precipitation
const PRECIP_LOW = ["Rain", "drizzle"];
const PRECIP_MEDIUM = ["Heavy rain"];
const PRECIP_MEDIUM_HIGH = [
  "Sleet",
  "Snow",
  "Freezing Rain",
  "Thunderstorm",
  "Tornado",
  "Squall",
];
const PRECIP_HIGH = ["Hail"];

// Score weights
let RISK_WEIGHT_LOW = 1;
let RISK_WEIGHT_MEDIUM = 3;
let RISK_WEIGHT_MEDIUM_HIGH = 5;
let RISK_WEIGHT_HIGH = 8;

// Total score thresholds
let RISK_THRESHOLD_MEDIUM = 4;
let RISK_THRESHOLD_MEDIUM_HIGH = 8;
let RISK_THRESHOLD_HIGH = 12;

// Zone size (°)
let ZONE_SIZE_US = 5;
let ZONE_SIZE_EUROPE = 10;
let ZONE_SIZE_ALASKA = 5;
let ZONE_SIZE_HAWAII = 5;

// ===================================================================================================================

// Demo airports (hardcoded)
const SHOW_DEMO_AIRPORTS = true;
const DEMO_AIRPORTS = [
  { code: "KCMH", name: "Columbus (NetJets HQ)", lat: 39.998, lon: -82.891 },
  {
    code: "KTEB",
    name: "Teterboro (NYC Biz Aviation)",
    lat: 40.85,
    lon: -74.06,
  },
  { code: "KAPA", name: "Centennial (Denver)", lat: 39.57, lon: -104.849 },
  { code: "KDAL", name: "Dallas Love Field", lat: 32.847, lon: -96.851 },
  { code: "KLAS", name: "Las Vegas", lat: 36.084, lon: -115.153 },
  { code: "EGGW", name: "London Luton", lat: 51.874, lon: -0.368 },
  {
    code: "KHPN",
    name: "Westchester County Airport",
    lat: 41.0683,
    lon: -73.7087,
  },
  { code: "KPBI", name: "Palm Beach Airport", lat: 26.6857, lon: -80.0928 },
  { code: "KBOS", name: "Boston Logon Airport", lat: 42.3656, lon: -71.0096 },
  { code: "KJAC", name: "Jackson Hole Airport", lat: 43.6088, lon: -110.7376 },
  { code: "KMDW", name: "Chicago Midway Airport", lat: 41.7868, lon: -87.7522 },
  { code: "KSDL", name: "Scottsdale Airport", lat: 33.6204, lon: -111.9153 },
  { code: "KEGE", name: "Eagle County Airport", lat: 39.6423, lon: -106.917 },
  {
    code: "LFPG",
    name: "Paris Charles de Gaulle Airport",
    lat: 49.0079,
    lon: 2.5508,
  },
  {
    code: "LPPT",
    name: "Lisbon Humberto Delgado Airport",
    lat: 38.7742,
    lon: -9.1342,
  },
  { code: "LIMC", name: "Milan Malpensa Airport", lat: 45.6301, lon: 8.7231 },
];

// Small dot for airports
const makeairportIcon = (hex) =>
  L.divIcon({
    className: "airport-dot",
    html: `<div style="
    width:12px;height:12px;border-radius:50%;
    background:${hex};border:2px solid #000;box-shadow:0 0 2px rgba(0,0,0,.4);
  "></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });

// API endpoints
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const PROXY_URL = `${API}/api/flights`;
const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

// Base map URLs
const TILE_URLS = {
  satellite:
    "https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=3VvJutzcnzqzLuFD42EP",
  osm: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
};

// Weather layers URLs
const WEATHER_LAYERS = {
  precipitation: `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  clouds: `https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  wind: `https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  temp: `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  pressure: `https://tile.openweathermap.org/map/pressure_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
};

// helpers
const msToKnots = (ms) => Math.round(ms * 1.94384);
const metersToFeet = (m) => Math.round(m * 3.28084);

const formatEtaHM = (min) => {
  if (min == null || !Number.isFinite(min)) return "En-route";
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} min`;
  if (r <= 0) return `${h}h`;
  return `${h}h ${r}m`;
};

const getNetJetsRegion = (cs) => {
  if (!cs) return "NetJets (Unknown Region)";
  if (cs.startsWith("EJA")) return "NetJets US";
  if (cs.startsWith("NJE")) return "NetJets Europe";
  if (cs.startsWith("NJU")) return "NetJets UK";
  if (cs.startsWith("NEJ")) return "NetJets China";
  return "NetJets (Unknown Region)";
};

// Check if plane matches filter criteria
const getRiskZoneForPoints = (riskPoints) => {
  if (riskPoints > 11) return "red";
  if (riskPoints >= 8 && riskPoints <= 11) return "orange";
  if (riskPoints >= 4 && riskPoints <= 7) return "yellow";
  return "green";
};

//A helper function that determines which temperature is the worst one
const determineWorstTemperature = (listofTemp) => {
  let listofscores = [];
  //detemine the highest temperature
  const highTemp = Math.max(...listofTemp);
  //determine the lowest temperature
  const lowTemp = Math.min(...listofTemp);

  //how far is it from the safe values
  const highDeviation = Math.max(0, highTemp - TEMP_SAFE_MAX);
  const lowDeviation = Math.max(0, TEMP_SAFE_MIN - lowTemp);

  //the farther away from 0, the riskest temp
  return highDeviation > lowDeviation ? highTemp : lowTemp;
};
// Risk scoring used by zones & planes
const setRiskCounter = (
  temperature,
  windSpeed,
  windGusts,
  precipitationType
) => {
  const tempCelsius = temperature - 273.15;
  let count = 0;

  // Temperature risk
  if (tempCelsius === undefined || tempCelsius === null){
    count += RISK_WEIGHT_LOW;
  }
  if (tempCelsius >= TEMP_SAFE_MIN && tempCelsius <= TEMP_SAFE_MAX) {
    count += RISK_WEIGHT_LOW;
  } else if (tempCelsius > TEMP_SAFE_MAX && tempCelsius <= TEMP_MEDIUM_MAX) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (
    (tempCelsius >= TEMP_MEDIUM_MAX && tempCelsius <= TEMP_HIGH_HOT) ||
    (tempCelsius >= TEMP_HIGH_COLD && tempCelsius < TEMP_SAFE_MIN)
  ) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else if (tempCelsius < TEMP_HIGH_COLD || tempCelsius > TEMP_HIGH_HOT) {
    count += RISK_WEIGHT_HIGH;
  }

  // Wind speed risk
  if (windSpeed < WIND_LOW || windSpeed === undefined || windSpeed === null) {
    count += RISK_WEIGHT_LOW;
  } else if (windSpeed < WIND_MEDIUM) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (windSpeed < WIND_HIGH) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else {
    count += RISK_WEIGHT_HIGH;
  }


  // Wind gust risk
  if (windGusts < GUST_LOW || windGusts === undefined || windGusts === null) {
    count += RISK_WEIGHT_LOW;
  } else if (windGusts <= GUST_MEDIUM) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (windGusts <= GUST_HIGH) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else {
    count += RISK_WEIGHT_HIGH;
  }

  // Precipitation risk
  if (PRECIP_LOW.includes(precipitationType)) {
    count += RISK_WEIGHT_LOW;
  } else if (PRECIP_MEDIUM.includes(precipitationType)) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (PRECIP_MEDIUM_HIGH.includes(precipitationType)) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else if (PRECIP_HIGH.includes(precipitationType)) {
    count += RISK_WEIGHT_HIGH;
  }

  return count;
};

const setRiskColor = (riskCount) => {
  if (riskCount > RISK_THRESHOLD_HIGH) return "#ff0000"; // red
  else if (riskCount > RISK_THRESHOLD_MEDIUM_HIGH) return "#ff8c00"; // orange
  else if (riskCount > RISK_THRESHOLD_MEDIUM) return "#ffff00"; // yellow
  else return "#00ff00"; // green
};

// Which zone region a point falls in (origin + size)
function regionForPoint(lat, lon) {
  // Europe (10° grid)
  if (lat >= 35 && lat <= 57 && lon >= -11 && lon <= 50) {
    return { minLat: 35, minLon: -11, size: ZONE_SIZE_EUROPE };
  }
  // US mainland (5° grid)
  if (lat >= 26 && lat <= 49 && lon >= -124 && lon <= -67) {
    return { minLat: 26, minLon: -124, size: ZONE_SIZE_US };
  }
  // Alaska (5° grid)
  if (lat >= 51 && lat <= 71 && lon >= -188 && lon <= -129) {
    return { minLat: 51, minLon: -188, size: ZONE_SIZE_ALASKA };
  }
  // Hawaii (5° grid)
  if (lat >= 17 && lat <= 29 && lon >= -179 && lon <= -153) {
    return { minLat: 17, minLon: -179, size: ZONE_SIZE_HAWAII };
  }
  // Fallback: 5° anchored at 0
  return { minLat: 0, minLon: 0, size: 5 };
}

// Snap to the zone’s grid center using that region’s origin
function snapToZoneGridCenter(lat, lon, { minLat, minLon, size }) {
  const latIdx = Math.round((lat - minLat) / size);
  const lonIdx = Math.round((lon - minLon) / size);
  return { lat: minLat + latIdx * size, lon: minLon + lonIdx * size };
}

// Haversine distance (km) between two points
function distanceKmBetween(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Initial bearing (deg) from A -> B
function bearingBetween(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (toDeg(θ) + 360) % 360;
}

// Project a point D km ahead along a bearing from (lat, lon)
function projectPoint(latDeg, lonDeg, bearingDeg, distanceKm) {
  const R = 6371; // km
  const brng = (bearingDeg * Math.PI) / 180;
  const lat1 = (latDeg * Math.PI) / 180;
  const lon1 = (lonDeg * Math.PI) / 180;
  const dR = distanceKm / R;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dR) +
      Math.cos(lat1) * Math.sin(dR) * Math.cos(brng)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2)
    );

  return {
    lat: (lat2 * 180) / Math.PI,
    lon: (((lon2 * 180) / Math.PI + 540) % 360) - 180,
  };
}

// Estimate when aircraft will reach orange/red zone along route
async function estimateRiskETA(lat, lon, Destlat, Destlon, groundspeedMps) {
  const totalKm = distanceKmBetween(lat, lon, Destlat, Destlon);
  const brg = bearingBetween(lat, lon, Destlat, Destlon);
  const kmPerSec = Math.max(groundspeedMps || 0, 1) / 1000;
  const STEP_KM = 50;
  const MAX_LOOKAHEAD_KM = 2000;

  const here = await getRiskAtPoint(lat, lon);
  if (here.points >= 8) {
    return { ts: Date.now(), atKm: 0, band: here.band, color: here.color };
  }

  let traveled = 0;
  const limit = Math.min(totalKm, MAX_LOOKAHEAD_KM);

  while (traveled < limit) {
    traveled += STEP_KM;
    const p = projectPoint(lat, lon, brg, traveled);
    const risk = await getRiskAtPoint(p.lat, p.lon);
    if (risk.points >= 8) {
      const seconds = traveled / kmPerSec;
      return {
        ts: Date.now() + Math.round(seconds * 1000),
        atKm: Math.round(traveled),
        band: risk.band,
        color: risk.color,
      };
    }
  }
  return null;
}

// Cache weather lookups per snapped cell (2 min TTL)
const aheadRiskCache = new Map();
const CACHE_TTL_MS = 120_000;

async function getRiskAtPoint(lat, lon) {
  const cfg = regionForPoint(lat, lon); // { minLat, minLon, size }
  const { lat: gLat, lon: gLon } = snapToZoneGridCenter(lat, lon, cfg);
  //store the snapped location of a grid center.
  const key = `${gLat.toFixed(2)},${gLon.toFixed(2)},${cfg.size}`;
  const hit = aheadRiskCache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit;

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${gLat}&lon=${gLon}&appid=${OPENWEATHER_API_KEY}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`owm ${r.status}`);
    const j = await r.json();

    const tempK = j?.main?.temp;
    const wind = j?.wind?.speed;
    const gust = j?.wind?.gust;
    const precip = j?.weather?.[0]?.main;

    const points = setRiskCounter(tempK, wind, gust, precip);
    const color = setRiskColor(points);
    const band =
      points > 11
        ? "High"
        : points >= 8
        ? "High/Medium"
        : points >= 4
        ? "Medium"
        : "Low/No";

    const val = {
      color,
      band,
      points,
      ts: Date.now(),
      gLat,
      gLon,
      tempK,
      wind,
      gust,
      precip,
    };
    aheadRiskCache.set(key, val);
    return val;
  } catch {
    const val = { color: "#00ff00", band: "Low/No", points: 0, ts: Date.now() };
    aheadRiskCache.set(key, val);
    return val;
  }
}
/*
Determines midpoints based on a flights prospective route. The function returns the position of midpoints. 
Longer flights have more midpoints. Roughtly 1 midpoint for hours taken to get to destination. Used to make
routePointMatrix.
*/
//Generate points along a route in a dictionary of a given flight based off of its origin and destination for routePointMatrix
function routePointRead(origin, destination, speed) {
  const [originLat, originLon] = origin;
  const [destLat, destLon] = destination;
  //determine the angle between the two points
  const angle = bearingBetween(originLat, originLon, destLat, destLon);
  const speedKmHr = speed * 3.6; //convert m/s to km/hr
  let listofRoutePoints = [];
  //add the flights origin and destination to the list
  listofRoutePoints.push([originLat, originLon]);
  //compute the haversine distance
  const distance = distanceKmBetween(originLat, originLon, destLat, destLon);
  if (distance) {
    let flightHours = distance / speedKmHr; //point for each hour traveled
    const midpointAmnt = Math.max(1, Math.floor(flightHours));
    //const midpointAmnt = 3;
    //let midpointDistance = distance/midpointAmnt;
    const step = distance / midpointAmnt;
    //determine location of each point and store in list
    for (let i = 1; i < midpointAmnt + 1; i++) {
      //break into section and add the sections up incrementally
      const d = step * i;
      //find the lat, lon of the new distance in the angle
      const p = projectPoint(originLat, originLon, angle, d);
      listofRoutePoints.push([p.lat, p.lon]);
      console.log("point added in routePoint ahead:", [p.lat, p.lon]);
    }
  }
  //list of lat and lon of mid points [[lat,lon], [lat,lon]]
  return listofRoutePoints;
}

// Guess des tination by closest demo airport
const setDestination = (heading, latitude, longitude, groundedStatus) => {
  let setdest = [[39.998, -82.891], "columbus"]; // default
  let dist = 1e9;
  //if a flight is grounded, set the destination to its current loacation
  if (groundedStatus === true) {
    return (setdest = [[latitude, longitude], "Grounded Area", "No valid code"]); //The flight is not at a recognized airport, but it is clearly landed.
  }
  DEMO_AIRPORTS.forEach((airport) => {
    const d = (latitude - airport.lat) ** 2 + (longitude - airport.lon) ** 2;
    //calculate the angle from the flight to the destination
    const angleToDest = bearingBetween(
      latitude,
      longitude,
      airport.lat,
      airport.lon
    );
    //if the flight is facing towards the airport, return true
    let facingAirport = true;
    if (
      Math.abs(angleToDest - heading) > 150 &&
      Math.abs(angleToDest - heading) < 210
    ) {
      facingAirport = false;
    } else {
      facingAirport = true;
    }
    if (d < dist && facingAirport) {
      dist = d;
      setdest = [[airport.lat, airport.lon], airport.name, airport.code];
    }
  });
  return setdest;
};

// Plane icon (SVG), rotated by heading
const createAircraftIcon = (heading, color = "#43A047") =>
  L.divIcon({
    className: "aircraft-marker",
    html: `
      <div style="transform: rotate(${heading || 0}deg);
      width: 25px;
      height: 25px;
      filter: drop-shadow(0 0 8px rgba(0,0,0,0.9));">
        <svg width="25" height="25" viewBox="0 0 25 25" fill="${color}" xmlns="http://www.w3.org/2000/svg">
          <path d="M9.02999 21.69L11.36 19.73C11.71 19.43 12.29 19.43 12.64 19.73L14.97 21.69C15.51 21.96 16.17 21.69 16.37 21.11L16.81 19.78C16.92 19.46 16.81 18.99 16.57 18.75L14.3 16.47C14.13 16.31 14 15.99 14 15.76V12.91C14 12.49 14.31 12.29 14.7 12.45L19.61 14.57C20.38 14.9 21.01 14.49 21.01 13.65V12.36C21.01 11.69 20.51 10.92 19.89 10.66L14.3 8.25C14.14 8.18 14 7.97 14 7.79V4.79C14 3.85 13.31 2.74 12.47 2.31c-.3-.15-.65-.15-.95 0-.84.43-1.53 1.55-1.53 2.49V7.8c0 .18-.14.39-.3.46L4.11 10.67C3.49 10.92 2.99 11.69 2.99 12.36v1.29c0 .84.63 1.25 1.4.92l4.91-2.12c.38-.17.7.04.7.47v2.85c0 .23-.13.55-.29.71l-2.27 2.28c-.24.24-.35.71-.24 1.02l.44 1.33c.18.58.84.85 1.35.58Z"/>
        </svg>
      </div>
    `,
    iconSize: [25, 25],
    iconAnchor: [10, 10],
  });

export default function MyMap({
  filters = {},
  onZoomToPlane,
  onPlanesUpdate,
  filterIcao24 = "",
  filterRiskZone = "all",
  riskSettings,
}) {
  const { flight = "" } = filters;

  const [isOpen, setIsOpen] = useState(false);
  const [mapType, setMapType] = useState("satellite");
  const [activeWeatherLayers, setActiveWeatherLayers] = useState([]);
  const [hasRisky, setHasRisky] = useState(false);
  const [riskyPlanes, setRiskyPlanes] = useState([]);
  const [showRiskPanel, setShowRiskPanel] = useState(false);
  const [riskyAirports, setRiskyAirports] = useState([]);
  const [panelTab, setPanelTab] = useState("all");
  const [flightFilter, setFlightFilter] = useState("all");
  const [zoneArea, setZoneArea] = useState("None");
  const [planesData, setPlanesData] = useState([]);
  const [activeWeatherLegend, setActiveWeatherLegend] = useState(null);
  const [latestPlanes, setLatestPlanes] = useState([]);
  const [verifiedAirports, setVerifiedAirports] = useState(new Map()); // Map of ICAO code -> airport data
  const [AlternativeRoutes, setAlternativeRoutes] = useState(new Map()); // Map of ICAO code -> airport data
  const [riskSearch, setRiskSearch] = useState("");

  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const baseRef = useRef(null);
  const weatherLayersRef = useRef({});
  const zoneLayersRef = useRef(null);
  const maxImageLayerRef = useRef(null);
  const markersRef = useRef({}); // icao24 -> marker
  const pathsRef = useRef({}); // icao24 -> polyline
  const timerRef = useRef(null);
  const airportsLayerRef = useRef(null);
  const destinationPathRef = useRef({});
  const midpointsRef = useRef([]); //list of midpoints for zone route zone matrix
  const planesDataRef = useRef([]);
  const verifiedAirportMarkersRef = useRef({}); // ICAO code -> marker for verified airports
  const verificationInProgressRef = useRef(new Set());
  const mapTransitioningRef = useRef(false);

  // Function to zoom to a specific plane by ICAO24
  const zoomToPlane = async (icao24) => {
    console.log("zoomToPlane called with ICAO24:", icao24);

    // First, try to find the plane in current markers
    const marker = markersRef.current[icao24];
    if (marker) {
      const position = marker.getLatLng();
      console.log("Found plane in markers, zooming to:", position);

      const map = mapRef.current;
      // First zoom to the plane normally
      map.setView([position.lat, position.lng], 15, { animate: true });

      // Then pan to offset for the drawer (200px right to account for 400px drawer)
      setTimeout(() => {
        map.panBy([200, 0], { animate: true, duration: 0.5 });
        marker.openPopup(); // Open the popup to highlight the plane
      }, 300); // Wait for zoom animation to mostly complete
      return;
    }

    // If not found in current markers, fetch fresh data
    console.log("Plane not found in markers, fetching fresh data...");
    try {
      const res = await fetch(PROXY_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const states = data.states || [];

      // Find the specific plane in the fresh data
      const planeState = states.find((state) => state[0] === icao24);
      if (
        planeState &&
        typeof planeState[6] === "number" &&
        typeof planeState[7] === "number"
      ) {
        const [, , , , , longitude, latitude] = planeState;
        console.log(
          "Found plane in fresh data, zooming to:",
          latitude,
          longitude
        );

        const map = mapRef.current;
        // First zoom to the plane normally
        map.setView([latitude, longitude], 15, { animate: true });

        // Update the aircraft display with fresh data to ensure the marker appears
        await zoomToPlane.updateAircraft(states);

        // Then pan to offset for the drawer (200px right to account for 400px drawer)
        setTimeout(() => {
          map.panBy([200, 0], { animate: true, duration: 0.5 });

          // Try to open popup after update and pan
          setTimeout(() => {
            const updatedMarker = markersRef.current[icao24];
            if (updatedMarker) {
              updatedMarker.openPopup();
            }
          }, 200);
        }, 300); // Wait for zoom animation to mostly complete
      } else {
        console.log("Plane not found in fresh data");
        alert("Plane not found or location unavailable");
      }
    } catch (error) {
      console.error("Error fetching fresh plane data:", error);
      alert("Error loading plane location");
    }
  };

  const fetchAllTiles = async (layer) => {
    try {
      const res = await fetch(
        `https://qja07quu3g.execute-api.us-east-2.amazonaws.com/tile?layer=${layer}`
      );
      if (!res.ok) throw new Error(`Failed to fetch tiles for ${layer}`);
      const data = await res.json();
      return data.url;
    } catch (err) {
      console.error(err);
    }
  };

  const zoomToAirport = (code) => {
    const ap = DEMO_AIRPORTS.find((a) => a.code === code);
    if (!ap) return;
    const map = mapRef.current;
    if (map) map.setView([ap.lat, ap.lon], 8, { animate: true });
  };

  const addVerifiedAirport = async (icaoCode, icao24 = null) => {
    if (!icaoCode) {
      return;
    }

    const map = mapRef.current;
    if (!map) {
      return;
    }

    if (verifiedAirportMarkersRef.current[icaoCode]) {
      return verifiedAirportMarkersRef.current[icaoCode];
    }

    const isDemoAirport = DEMO_AIRPORTS.some((ap) => ap.code === icaoCode);
    if (isDemoAirport) {
      return;
    }

    try {
      const airportData = await getAirportByICAO(icaoCode);
      if (!airportData) {
        return;
      }

      const { color, band, points } = await getRiskAtPoint(
        airportData.lat,
        airportData.lon
      );

      const popupContent = `
      <div style="font-family:Arial, sans-serif; line-height:1.4;">
        <strong>${airportData.code}</strong><br>
        ${airportData.name}<br>
        <div style="margin-top:6px;">
          <strong>Risk:</strong> ${band} (score: ${points})
          <span style="
            display:inline-block;width:12px;height:12px;border-radius:50%;
            background-color:${color};border:1px solid #000;margin-left:6px;
            vertical-align:middle;
          "></span>
        </div>
        <div style="margin-top:6px;font-size:12px;color:#666;">
          <em>Verified destination airport</em>
        </div>
      </div>
    `;

      const marker = L.marker([airportData.lat, airportData.lon], {
        icon: makeairportIcon(color),
        zIndexOffset: 100,
        interactive: true,
        bubblingMouseEvents: false,
      });

      marker.bindPopup(popupContent);

      marker.on("mousedown", (e) => {
        try {
          L.DomEvent.stopPropagation(e);
          if (map.hasLayer(marker)) {
            marker.openPopup();
          }
        } catch (error) {
          console.warn("Error opening airport popup:", error);
        }
      });

      marker.addTo(map);

      verifiedAirportMarkersRef.current[icaoCode] = marker;

      setVerifiedAirports((prev) => {
        const next = new Map(prev);
        next.set(icaoCode, {
          ...airportData,
          riskColor: color,
          riskBand: band,
          riskPoints: points,
        });
        return next;
      });

      if (icao24 && destinationPathRef.current[icao24]) {
        const planeMarker = markersRef.current[icao24];
        if (planeMarker) {
          const planePos = planeMarker.getLatLng();
          destinationPathRef.current[icao24].setLatLngs([
            [planePos.lat, planePos.lng],
            [airportData.lat, airportData.lon],
          ]);
        }
      }

      return airportData;
    } catch (error) {
      console.error(`Error adding verified airport ${icaoCode}:`, error);
      return null;
    }
  };

  // Expose zoomToPlane function to parent component
  useEffect(() => {
    if (onZoomToPlane) {
      onZoomToPlane.current = zoomToPlane;
    }
  }, [onZoomToPlane]);

  // Build a base layer for the selected map type
  const buildBaseLayer = (type) => {
    if (type === "satellite") {
      return L.tileLayer(TILE_URLS.satellite, {
        attribution:
          '&copy; <a href="https://www.maptiler.com/">MapTiler</a> | &copy; OpenStreetMap',
        maxZoom: 18,
        noWrap: true,
      });
    }
    // "weather", "zone", and "max" use OSM as a base
    return L.tileLayer(TILE_URLS.osm, {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
      noWrap: true,
    });
  };

  // Init map once
  useEffect(() => {
    const map = L.map(mapDivRef.current, {
      center: [39.998, -82.891], // Columbus, OH
      zoom: 4,
      minZoom: 2,
      maxZoom: 18,
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      maxBoundsViscosity: 1.0,
      worldCopyJump: false,
      zoomControl: false,
    });
    mapRef.current = map;

    L.control
      .zoom({
        position: "topright",
      })
      .addTo(map);

    baseRef.current = buildBaseLayer(mapType).addTo(map);

    const apPane = map.createPane("apPane");
    apPane.style.zIndex = 650;

    // Prints the map that is currently displayed in different sizes and formats
    L.easyPrint({
      title: "Print Map Buttons",
      position: "topright",
      sizeModes: ["Current", "A4Portrait", "A4Landscape"],
      fileName: "map-print",
      exportOnly: true,
      hideControlContainer: true,
    }).addTo(map);

    let airportTimer = null;

    // Show demo airports under planes
    // Airport markers with risk popups
    if (SHOW_DEMO_AIRPORTS) {
      const demoAirportsLayer = L.layerGroup().addTo(map);
      airportsLayerRef.current = demoAirportsLayer;

      async function renderAirports() {
        demoAirportsLayer.clearLayers();
        let temp = [];

        for (const airport of DEMO_AIRPORTS) {
          const { color, band, points, tempK, wind, gust, precip } =
            await getRiskAtPoint(airport.lat, airport.lon);

          if (color === "#ff8c00" || color === "#ff0000") {
            temp.push({
              code: airport.code,
              name: airport.name,
              riskColor: color,
              riskBand: band,
              riskPoints: points,
            });
          }

          const marker = L.marker([airport.lat, airport.lon], {
            icon: makeairportIcon(color),
            zIndexOffset: 100,
            pane: "apPane",
            interactive: true,
            bubblingMouseEvents: false,
          }).addTo(demoAirportsLayer);

          marker.bindPopup(
            '<div style="font-size:12px;color:#666;">Loading…</div>'
          );

          marker.on("popupopen", () => {
            const allInbound =
              planesDataRef.current?.filter((p) => {
                if (!p.destination) return false;
                if (
                  p.destination
                    .toLowerCase()
                    .includes(airport.code.toLowerCase())
                )
                  return true;

                const airportCity = airport.name
                  .split("(")[0]
                  .trim()
                  .toLowerCase();
                return p.destination.toLowerCase().includes(airportCity);
              }) || [];

            const maxToShow = 3;
            const initialFlights = allInbound.slice(0, maxToShow);

            const renderFlightRow = (f) => {
              const displayCallsign =
                (f.callsign || "").toString().trim().replace(/\s+/g, "") ||
                (f.icao24 ? f.icao24.toUpperCase() : "Unknown");

              const etaText = f.isAirborne
                ? formatEtaHM(f.etaMinutes)
                : "On Ground";

              return `
          <div style="display:flex;align-items:center;margin:4px 0;font-size:13px;">
            <strong style="margin-left:4px;">${displayCallsign}</strong>
            <span style="
              background:${f.riskColor};
              width:10px;height:10px;border-radius:50%;
              border:1px solid #000;margin-left:6px;
            "></span>
            <span style="margin-left:8px;color:#666;">${etaText}</span>
          </div>
       `;
            };

            const container = document.createElement("div");
            container.style.fontFamily = "Arial, sans-serif";
            container.style.lineHeight = "1.4";

            container.innerHTML = `
        <strong>${airport.code}</strong><br>
          ${airport.name}<br>
            <div style="margin-top:6px;">
              <strong>Risk:</strong> ${band} (score: ${points})
              <span style="
                display:inline-block;width:12px;height:12px;border-radius:50%;
                background-color:${color};border:1px solid #000;margin-left:6px;
                vertical-align:middle;
            "></span>
            <br>
                <div style= "font-size: 12px; margin-left:10px;" >
                  Temperature: ${(tempK - 273.15).toFixed(2)} °C <br>
                  Wind Speed: ${wind} <br>
                  Wind Gust: ${gust} <br>
                  Precipitation: ${precip}
                </div>
          </div>

        <div style="margin-top:10px;">
          <strong>Inbound Flights:</strong><br>
        <div class="airport-inbound-list">
          ${
            initialFlights.length
              ? initialFlights.map(renderFlightRow).join("")
              : `<div style="font-size:13px;color:#666;">None</div>`
          }
        </div>

          ${
            allInbound.length > maxToShow
              ? `<div style="margin-top:4px;">
                  <a href="#" class="airport-more-link" style="font-size:12px;color:#007bff;text-decoration:none;">
                    Show all (${allInbound.length})
                  </a>
                </div>`
              : ""
          }
          </div>
        `;

            marker.setPopupContent(container);

            // Show all or Show less
            if (allInbound.length > maxToShow) {
              const listEl = container.querySelector(".airport-inbound-list");
              const linkEl = container.querySelector(".airport-more-link");
              let expanded = false;

              linkEl.addEventListener("click", (e) => {
                e.preventDefault();
                expanded = !expanded;

                const flightsToRender = expanded
                  ? allInbound
                  : allInbound.slice(0, maxToShow);

                listEl.innerHTML = flightsToRender
                  .map(renderFlightRow)
                  .join("");

                linkEl.textContent = expanded
                  ? "Show less"
                  : `Show all (${allInbound.length})`;
              });
            }
          });
        }
        setRiskyAirports(temp);
      }

      renderAirports();
      airportTimer = setInterval(renderAirports, 90_000); // refresh every 90sec
    }

    const updateAircraft = async (states) => {
      const current = new Set();
      const markers = markersRef.current;
      const paths = pathsRef.current;
      const planesData = [];

      for (const s of states) {
        const [
          icao24,
          callsign,
          origin_country,
          time_position,
          last_contact,
          longitude,
          latitude,
          baro_altitude,
          on_ground,
          velocity,
          true_track,
          vertical_rate,
        ] = s;

        if (!callsign) continue;
        const cs = callsign.trim().toUpperCase();
        const isNJ = ["EJA", "NJE", "NJU", "NEJ"].some((p) => cs.startsWith(p));
        if (!isNJ) continue;

        if (flight && !cs.includes(String(flight).trim().toUpperCase()))
          continue;
        if (typeof latitude !== "number" || typeof longitude !== "number")
          continue;

        //color planes by max risk along the route (current, mid, and destination)
        const heading = true_track || 0;
        const destination = setDestination(
          heading,
          latitude,
          longitude,
          on_ground
        );
        // const angleToDest = bearingBetween(
        //   latitude,
        //   longitude,
        //   destination[0][0],
        //   destination[0][1]
        // );
        const [destLat, destLon] = destination[0];
        //the code of the airport the flight is heading too.
        const ICAOcode = destination[2];

        const routeDistanceKm = distanceKmBetween(
          latitude,
          longitude,
          destLat,
          destLon
        );

        const etaRisk = await estimateRiskETA(
          latitude,
          longitude,
          destLat,
          destLon,
          velocity || 0
        );

        //Implementation of a flights risk level based off of its hourly distance.
        const pathPoints = routePointRead(
          [latitude, longitude],
          destination[0],
          velocity
        );
        const numPathPoints = pathPoints.length;
        console.log("number of path points from function", numPathPoints);
        let points = -1;
        let riskTs; //???
        let band;
        let color;
        let precipitationSet = new Set();
        let tempList = [];
        let windSpeedList = [];
        let windGustList = [];
        let currentTemp = null;
        let currentWindSpeed = null;
        let currentWindGust = null;

        midpointsRef.current.push(pathPoints); //passed for current zone map.

        //get the risk at each path point
        const riskPromises = pathPoints.map(([lat, lon]) =>
          getRiskAtPoint(lat, lon)
        );
        const riskResults = await Promise.all(riskPromises);

        //risk read at the planes location for current weather status
        const currentRisk = riskResults[0];
        currentTemp = (currentRisk.tempK - 273.15).toFixed(2);
        currentWindSpeed = currentRisk.wind;
        currentWindGust = currentRisk.gust;

        //iterate each risk to find and store critical values:
        riskResults.forEach((risk) => {
          if (risk.points > points) {
            points = risk.points;
            riskTs = risk.ts;
            band = risk.band;
            color = risk.color;
          }
          //store these values for finding the critical factors
          tempList.push(risk.tempK - 273.15);
          windSpeedList.push(risk.wind);
          windGustList.push(risk.gust);
          if (risk.precip) precipitationSet.add(risk.precip); //What weather will the flight encounter (no repeats)
        });
        //determine the critical weather factors based off of the storage
        const worstTempC = determineWorstTemperature(tempList);
        const worstWindSpeed = Math.max(...windSpeedList);
        const worstWindGust = Math.max(...windGustList);
        const precipitationEncountered = [...precipitationSet]; //an array of percipitation encountered.

        const isAirborne = !on_ground && (velocity ?? 0) > 10; // simple threshold
        const speedKts = velocity ? msToKnots(velocity) : 0;
        const speedKmH = speedKts * 1.852;

        let etaMinutes = null;
        if (isAirborne && routeDistanceKm > 2 && speedKmH > 30) {
          const etaHours = routeDistanceKm / speedKmH;
          etaMinutes = Math.round(etaHours * 60);
        }

        current.add(icao24);
        const pos = [latitude, longitude];

        planesData.push({
          icao24,
          ICAO: ICAOcode,
          callsign: cs,
          origin_country: origin_country || "Unknown",
          region: getNetJetsRegion(cs),
          status: on_ground ? "On Ground" : "Airborne",
          altitude_ft: baro_altitude ? metersToFeet(baro_altitude) : null,
          speed_kts: velocity ? msToKnots(velocity) : null,
          heading: Math.round(heading),
          latitude,
          longitude,
          last_contact,
          riskPoints: points,
          riskBand: band,
          riskColor: color,
          riskTs,
          riskEtaTs: etaRisk?.ts || null,
          riskEtaKm: etaRisk?.atKm || null,
          riskEtaBand: etaRisk?.band || null,
          destination: destination[1],
          etaMinutes,
          isAirborne,
        });

        const formatUTC = (ts) =>
          new Date(ts).toLocalTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timezone: "UTC",
          }) + " UTC";

        const popup = `
          <div class="flight-info">
            <div class="flight-callsign"><strong>${cs}</strong></div>
            <div class="flight-details">
              <strong>ICAO24:</strong> ${icao24}<br>
              <strong>Predicted Destination:</strong> ${destination[1]}<br>
              <strong>Country:</strong> ${origin_country || "Unknown"}<br>
              <strong>Region:</strong> ${getNetJetsRegion(cs)}<br>
              <strong>Status:</strong> ${
                on_ground ? "On Ground" : "Airborne"
              }<br>
              <strong>Altitude:</strong> ${
                baro_altitude ? metersToFeet(baro_altitude) + " ft" : "Unknown"
              }<br>
              <strong>Speed:</strong> ${
                velocity ? msToKnots(velocity) + " kts" : "Unknown"
              }<br>
              <strong>Heading:</strong> ${Math.round(heading)}°<br>

              <div class="Risk-Flight-Details" style="margin-top:4px;">
                <strong>Route risk:</strong> ${band} (score: ${points})
                <span style="
                  display:inline-block;width:12px;height:12px;border-radius:50%;
                  background-color:${color};margin:0 5px;vertical-align:middle;
                "></span>
                <br>
                <div style ="font-size: 12px;">
                <div style="display: flex; justify-content: space-between;">
                    <span> <strong> Current Weather </strong> </span>
                    <span> <strong> Critical Weather </strong> </span> 
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span>Temp: ${currentTemp} °C </span>
                    <span>Temp: ${worstTempC.toFixed(2)} °C </span> 
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span> Wind Speed: ${currentWindSpeed} m/s </span>
                    <span> Wind Speed: ${worstWindSpeed} m/s </span>
                  </div>
                  <div style = "display: flex; justify-content: space-between;">
                    <span> Wind Gust: ${currentWindGust} m/s </span>
                    <span> Wind Gust: ${worstWindGust} m/s </span>
                  </div>
                Precipitation: ${precipitationEncountered}<br>
                </div>
              </div>

              <button 
                onclick="window.verifyFlightInfo_${icao24}()" 
                style="
                  margin-top: 8px;
                  padding: 6px 12px;
                  background: #4CAF50;
                  color: white;
                  border: none;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 13px;
                "
              >
                Verify Flight Information
              </button>
              
              <button 
                onclick="window.AlternativeRoutes_${icao24}()" 
                style="
                  margin-top: 8px;
                  padding: 6px 12px;
                  background: #110b8bff;
                  color: white;
                  border: none;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 13px;
                "
              >
                Alternative Routes
              </button>

              <div id="verified-info-${icao24}" style="display:none; margin-top:10px; padding:8px; background:#f0f0f0; border-radius:4px;">
                <strong>Loading...</strong>
              </div>

               <div id="alternativeRouteInfo-${icao24}" style="display:none; margin-top:10px; padding:8px; background:#f0f0f0; border-radius:4px;">
                <strong>Loading...</strong>
              </div>

            </div>
          </div>
        `;

        if (markers[icao24]) {
          const m = markers[icao24];
          m.setLatLng(pos);
          m.setIcon(createAircraftIcon(heading, color));

          if (!m.getPopup() || !m.getPopup().isOpen()) {
            m.setPopupContent(popup);
          }

          // Apply filter visibility
          const planeRiskZone = getRiskZoneForPoints(points);
          const matchesIcaoFilter =
            !filterIcao24 ||
            icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
            cs.toLowerCase().includes(filterIcao24.toLowerCase());
          const matchesRiskFilter =
            filterRiskZone === "all" || planeRiskZone === filterRiskZone;
          const shouldShow = matchesIcaoFilter && matchesRiskFilter;

          if (shouldShow) {
            if (!map.hasLayer(m)) map.addLayer(m);
          } else {
            if (map.hasLayer(m)) map.removeLayer(m);
          }

          if (!window[`verifyFlightInfo_${icao24}`]) {
            window[`verifyFlightInfo_${icao24}`] = async () => {
              if (verificationInProgressRef.current.has(icao24)) {
                return;
              }

              const verifiedDiv = document.getElementById(
                `verified-info-${icao24}`
              );
              if (!verifiedDiv || !verifiedDiv.isConnected) {
                verificationInProgressRef.current.delete(icao24);
                return;
              }

              verificationInProgressRef.current.add(icao24);
              verifiedDiv.style.display = "block";
              verifiedDiv.innerHTML = "<strong>Loading...</strong>";

              try {
                const flight = await getFlightByCallsign(cs);
                const airports = getAirportInfo(flight);

                if (!verifiedDiv.isConnected) {
                  verificationInProgressRef.current.delete(icao24);
                  return;
                }

                if (airports) {
                  verifiedDiv.innerHTML = `
                    <div style="font-size: 13px;">
                      <strong style="color: #4CAF50;">✓ Verified Flight Route</strong><br>
                      <strong>Origin:</strong> ${airports.departure.airport} ${
                    airports.departure.icao
                      ? `(${airports.departure.icao})`
                      : ""
                  }<br>
                      <strong>Destination:</strong> ${
                        airports.arrival.airport
                      } ${
                    airports.arrival.icao ? `(${airports.arrival.icao})` : ""
                  }
                    </div>
                  `;

                  if (airports.departure.icao) {
                    await addVerifiedAirport(airports.departure.icao);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                  }
                  if (airports.arrival.icao) {
                    await addVerifiedAirport(airports.arrival.icao, icao24);
                  }
                } else {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Unable to verify flight information</div>';
                }
              } catch (error) {
                console.error("Verification error:", error);
                if (verifiedDiv.isConnected) {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Error verifying flight information</div>';
                }
              } finally {
                verificationInProgressRef.current.delete(icao24);
              }
            };
          }

          const path = paths[icao24];
          if (path) {
            const latLngs = path.getLatLngs();
            if (latLngs.length > 30) latLngs.shift();
            latLngs.push(pos);
            path.setLatLngs(latLngs);

            if (shouldShow) {
              if (!map.hasLayer(path)) map.addLayer(path);
            } else {
              if (map.hasLayer(path)) map.removeLayer(path);
            }
          }

          const destPaths = destinationPathRef.current;
          if (destPaths[icao24]) {
            destPaths[icao24].setLatLngs([pos, destinationPos]);
            //const distance = distanceKmBetween(originLat, originLon, destLat, destLon);

            if (shouldShow) {
              if (!map.hasLayer(destPaths[icao24]))
                map.addLayer(destPaths[icao24]);
            } else {
              if (map.hasLayer(destPaths[icao24]))
                map.removeLayer(destPaths[icao24]);
            }
          } else {
            //const pathPoints = routePointRead([latitude, longitude], destination[0], velocity);
            const destPath = L.polyline(pathPoints, {
              color: "black",
              dashArray: "5,5",
              weight: 2,
              opacity: 0.7,
            });

            if (shouldShow) {
              destPath.addTo(map);
            }

            destPaths[icao24] = destPath;
          }
        } else {
          // Apply filter visibility
          const planeRiskZone = getRiskZoneForPoints(points);
          const matchesIcaoFilter =
            !filterIcao24 ||
            icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
            cs.toLowerCase().includes(filterIcao24.toLowerCase());
          const matchesRiskFilter =
            filterRiskZone === "all" || planeRiskZone === filterRiskZone;
          const shouldShow = matchesIcaoFilter && matchesRiskFilter;

          const m = L.marker(pos, {
            icon: createAircraftIcon(heading, color),
          }).bindPopup(popup);

          if (shouldShow) {
            m.addTo(map);
          }

          markers[icao24] = m;

          if (!window[`verifyFlightInfo_${icao24}`]) {
            window[`verifyFlightInfo_${icao24}`] = async () => {
              if (verificationInProgressRef.current.has(icao24)) {
                return;
              }

              const verifiedDiv = document.getElementById(
                `verified-info-${icao24}`
              );
              if (!verifiedDiv || !verifiedDiv.isConnected) {
                verificationInProgressRef.current.delete(icao24);
                return;
              }

              verificationInProgressRef.current.add(icao24);
              verifiedDiv.style.display = "block";
              verifiedDiv.innerHTML = "<strong>Loading...</strong>";

              try {
                const flight = await getFlightByCallsign(cs);
                const airports = getAirportInfo(flight);

                if (!verifiedDiv.isConnected) {
                  verificationInProgressRef.current.delete(icao24);
                  return;
                }

                if (airports) {
                  verifiedDiv.innerHTML = `
                    <div style="font-size: 13px;">
                      <strong style="color: #4CAF50;">✓ Verified Flight Route</strong><br>
                      <strong>Origin:</strong> ${airports.departure.airport} ${
                    airports.departure.icao
                      ? `(${airports.departure.icao})`
                      : ""
                  }<br>
                      <strong>Destination:</strong> ${
                        airports.arrival.airport
                      } ${
                    airports.arrival.icao ? `(${airports.arrival.icao})` : ""
                  }
                    </div>
                  `;

                  if (airports.departure.icao) {
                    await addVerifiedAirport(airports.departure.icao);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                  }
                  if (airports.arrival.icao) {
                    await addVerifiedAirport(airports.arrival.icao, icao24);
                  }
                } else {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Unable to verify flight information</div>';
                }
              } catch (error) {
                console.error("Verification error:", error);
                if (verifiedDiv.isConnected) {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Error verifying flight information</div>';
                }
              } finally {
                verificationInProgressRef.current.delete(icao24);
              }
            };
          }
          //What happens when you click the button for Alternative routes for a given flight
          if (!window[`AlternativeRoutes_${icao24}`]) {
            window[`AlternativeRoutes_${icao24}`] = async () => {
              const AlternativeRoutesDiv = document.getElementById(
                `alternativeRouteInfo-${icao24}`
              );
              
              if (!AlternativeRoutesDiv) return;
              AlternativeRoutesDiv.style.display = "block";
              AlternativeRoutesDiv.innerHTML = "<strong>Loading...</strong>";

              //implementation
              //search for nearby airports within a radius
              const searchRadiusMiles = 10; // 50 miles
              //convert miles to km
              const searchRadiusKm = searchRadiusMiles * 1.60934;
              //A storage of results containg the airport name, risk band, and risk score. Displayed on button click
              let displayAlternativeRisks = [];
              //iterate through all airports to find this within the search radius.
              try{
                const nearbyAirports =  await getAirportsByDist(latitude, longitude, searchRadiusKm);
                if (!nearbyAirports) {
                return;
                }
                //if the flight is grounded, do not call the function and end. (div by 0)
                if (on_ground){
                  AlternativeRoutesDiv.innerHTML = `
                <div style="font-size: 13px;">
                  <strong>This flight is grounded </strong><br>
                </div>
              `;
                  return;
                }
                //iterate through each of the valid airports:
                for (const validAirport of nearbyAirports){
                  //search for the risk level if the plane were flying to this airport instead.
                  //read the points along the points (determine where and how many)

                  
                  const alternativePathPoints = routePointRead(
                    [latitude, longitude],
                    [validAirport[0].lat, validAirport[0].lon],
                    velocity
                  );
                  //determine the risk at each each airport
                  const alternativeRiskPromises = alternativePathPoints.map(
                    ([lat, lon]) => getRiskAtPoint(lat, lon)
                  );
                  const alternativeRiskResults = await Promise.all(
                    alternativeRiskPromises
                  );
                  //determine which point had the worst risk for calulating the flights risk level
                  let riskScore = -1; //will be changed later
                  let riskBand;
                  let riskColor; //may not need
                  alternativeRiskResults.forEach((riskPoint) => {
                    if (riskPoint.points > riskScore) {
                      riskScore = riskPoint.points;
                      riskBand = riskPoint.band;
                      riskColor = riskPoint.color; //may not need
                    }
                  });
                  //push the results to the list
                  displayAlternativeRisks.push({
                    name: validAirport[0].name,
                    score: riskScore,
                    band: riskBand,
                    color: riskColor,
                    distance: validAirport[1].toFixed(2),
                  });

                }

              }
              catch (error) {
                console.error(`Error adding verified airport ${icao24}:`, error);
                return null;
              }
              // for (const airport of DEMO_AIRPORTS) {
              //   const distToAirport = distanceKmBetween(
              //     latitude,
              //     longitude,
              //     airport.lat,
              //     airport.lon
              //   );
              //   if (
              //     distToAirport <= searchRadiusKm &&
              //     !(airport.code.toLowerCase() === ICAOcode.toLowerCase())
              //   ) {
              //     //search for the risk level if the plane were flying to this airport instead.
              //     //read the points along the points (determine where and how many)
              //     const alternativePathPoints = routePointRead(
              //       [latitude, longitude],
              //       [airport.lat, airport.lon],
              //       velocity
              //     );
              //     //determine the risk at each point
              //     const alternativeRiskPromises = alternativePathPoints.map(
              //       ([lat, lon]) => getRiskAtPoint(lat, lon)
              //     );
              //     const alternativeRiskResults = await Promise.all(
              //       alternativeRiskPromises
              //     );
              //     //determine which point had the worst risk for calulating the flights risk level
              //     let riskScore = -1; //will be changed later
              //     let riskBand;
              //     let riskColor; //may not need
              //     alternativeRiskResults.forEach((riskPoint) => {
              //       if (riskPoint.points > riskScore) {
              //         riskScore = riskPoint.points;
              //         riskBand = riskPoint.band;
              //         riskColor = riskPoint.color; //may not need
              //       }
              //     });
              //     //push the results to the list
              //     displayAlternativeRisks.push({
              //       name: airport.name,
              //       score: riskScore,
              //       band: riskBand,
              //       color: riskColor,
              //       distance: distToAirport.toFixed(2),
              //     });
              //   }
              // }
              // //if there are valid entries, display them in the html
              if (displayAlternativeRisks.length > 0) {
                // // Sort by risk score (lowest first)
                // displayAlternativeRisks
                //   .sort((a, b) => b.score - a.score)
                //   .reverse();

                const displayHtml = displayAlternativeRisks
                  .map(
                    (entry) => `
                <div style="font-size: 13px; margin-bottom: 8px; display: flex; align-items: center;">
                  <span style="
                    display: inline-block;
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background-color: ${entry.color};
                    border: 1px solid #000;
                    margin-right: 6px;
                  "></span>
                  <div style="display: flex; justify-content: space-between;">
                    <span> <strong>${entry.name}</strong> <br>${entry.band} Risk</span>
                    <span>Score: ${entry.score}<br>${entry.distance} Km away</span>
                  </div>
                </div>
              `
                  )
                  .join("");

                AlternativeRoutesDiv.innerHTML = `
                <div style="font-size: 13px;">
                  <strong>Alternative Routes within ${searchRadiusMiles} miles:</strong><br>
                  ${displayHtml}
                </div>
              `;
              } else {
                AlternativeRoutesDiv.innerHTML =
                  '<div style="color: #f44336;">No alternative routes found within search radius</div>';
              }
            };
          }

          const path = L.polyline([pos], {
            color: "#7cc7ff",
            weight: 2,
            opacity: 0.6,
          });

          if (shouldShow) {
            path.addTo(map);
          }

          paths[icao24] = path;

          const destPath = L.polyline([pos, destination[0]], {
            color: "black",
            dashArray: "5,5",
            weight: 2,
            opacity: 0.7,
          });

          if (shouldShow) {
            destPath.addTo(map);
          }

          destinationPathRef.current[icao24] = destPath;
        }
      }

      Object.keys(markers).forEach((id) => {
        if (!current.has(id)) {
          map.removeLayer(markers[id]);
          map.removeLayer(paths[id]);
          if (destinationPathRef.current[id]) {
            map.removeLayer(destinationPathRef.current[id]);
            delete destinationPathRef.current[id];
          }
          if (window[`verifyFlightInfo_${id}`]) {
            delete window[`verifyFlightInfo_${id}`];
          }
          if (window[`AlternativeRoutes_${id}`]) {
            delete window[`AlternativeRoutes_${id}`];
          }
          delete markers[id];
          delete paths[id];
        }
      });

      // Alert if planes are orange or red
      const risky = planesData.filter(
        (p) => p.riskColor === "#ff8c00" || p.riskColor === "#ff0000"
      );
      setHasRisky(risky.length > 0 || riskyAirports.length > 0);
      setRiskyPlanes(risky);
      setPlanesData(planesData);
      planesDataRef.current = planesData;

      if (onPlanesUpdate) {
        onPlanesUpdate(planesData);
      }
    };

    // Store updateAircraft function so zoomToPlane can access it
    zoomToPlane.updateAircraft = updateAircraft;

    // Fetch + draw planes
    const fetchFlightData = async () => {
      try {
        const res = await fetch(PROXY_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        await updateAircraft(data.states || []);
      } catch (e) {
        console.error("flight fetch error:", e);
      }
    };

    // initial + interval
    fetchFlightData();
    timerRef.current = setInterval(fetchFlightData, 90000);

    return () => {
      clearInterval(timerRef.current);
      if (airportTimer) clearInterval(airportTimer);
      Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
      Object.values(pathsRef.current).forEach((p) => map.removeLayer(p));
      Object.values(destinationPathRef.current).forEach((p) =>
        map.removeLayer(p)
      );
      Object.values(verifiedAirportMarkersRef.current).forEach((m) =>
        map.removeLayer(m)
      );
      Object.keys(markersRef.current).forEach((id) => {
        if (window[`verifyFlightInfo_${id}`]) {
          delete window[`verifyFlightInfo_${id}`];
        }
        if (window[`AlternativeRoutes_${id}`]) {
          delete window[`AlternativeRoutes_${id}`];
        }
      });
      markersRef.current = {};
      pathsRef.current = {};
      destinationPathRef.current = {};
      verifiedAirportMarkersRef.current = {};
      map.remove();
    };
  }, []); // init once

  const COLOR_PRIORITY = {
    "#ff0000": 3, // Red
    "#ff8c00": 2, // Orange
    "#ffff00": 1, // Yellow
    "#00ff00": 0, // Green
  };

  const colorPriority = (c) => COLOR_PRIORITY[(c || "").toLowerCase()] ?? -1;
  const compareAirport = (a, b) => {
    const c = colorPriority(b.riskColor) - colorPriority(a.riskColor);
    if (c) return c;
    const p = (b.riskPoints ?? 0) - (a.riskPoints ?? 0);
    if (p) return p;
    return (a.name || "").localeCompare(b.name || "");
  };

  const comparePlane = (a, b) => {
    const c = colorPriority(b.riskColor) - colorPriority(a.riskColor);
    if (c) return c;
    const p = (b.riskPoints ?? 0) - (a.riskPoints ?? 0);
    if (p) return p;
    const akm = a.riskEtaKm ?? Number.POSITIVE_INFINITY;
    const bkm = b.riskEtaKm ?? Number.POSITIVE_INFINITY;
    return akm - bkm;
  };

  // Apply filter visibility when filters change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markers = markersRef.current;
    const paths = pathsRef.current;
    const destPaths = destinationPathRef.current;

    Object.keys(markers).forEach((icao24) => {
      const marker = markers[icao24];
      const path = paths[icao24];
      const destPath = destPaths[icao24];

      // Get plane data to check filters
      const planeData = planesData.find((p) => p.icao24 === icao24);
      if (!planeData) return;

      const planeRiskZone = getRiskZoneForPoints(planeData.riskPoints);
      const matchesIcaoFilter =
        !filterIcao24 ||
        icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
        (planeData.callsign &&
          planeData.callsign
            .toLowerCase()
            .includes(filterIcao24.toLowerCase()));
      const matchesRiskFilter =
        filterRiskZone === "all" || planeRiskZone === filterRiskZone;
      const shouldShow = matchesIcaoFilter && matchesRiskFilter;

      // Show or hide marker
      if (shouldShow) {
        if (!map.hasLayer(marker)) map.addLayer(marker);
        if (path && !map.hasLayer(path)) map.addLayer(path);
        if (destPath && !map.hasLayer(destPath)) map.addLayer(destPath);
      } else {
        if (map.hasLayer(marker)) map.removeLayer(marker);
        if (path && map.hasLayer(path)) map.removeLayer(path);
        if (destPath && map.hasLayer(destPath)) map.removeLayer(destPath);
      }
    });
  }, [filterIcao24, filterRiskZone, planesData]);
  // Swap basemap when mapType changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    mapTransitioningRef.current = true;

    try {
      if (baseRef.current) {
        map.removeLayer(baseRef.current);
      }
    } catch (e) {
      console.warn("Error removing base layer:", e);
    }

    baseRef.current = buildBaseLayer(mapType).addTo(map);

    setTimeout(() => {
      mapTransitioningRef.current = false;
    }, 500);

    if (mapType !== "zone") {
      const layers = Object.values(weatherLayersRef.current);
      if (layers.length) {
        layers.forEach((lyr) => {
          try {
            if (map.hasLayer(lyr)) {
              map.removeLayer(lyr);
            }
          } catch (e) {
            console.warn("Error removing weather layer:", e);
          }
        });
      }
      weatherLayersRef.current = {};
      setActiveWeatherLayers((prev) => (prev.length ? [] : prev));
    }
    if (mapType !== "zone" && zoneLayersRef.current) {
      try {
        if (map.hasLayer(zoneLayersRef.current)) {
          map.removeLayer(zoneLayersRef.current);
        }
      } catch (e) {
        console.warn("Error removing zone layer:", e);
      }
      zoneLayersRef.current = null;
    }
    if (mapType !== "max" && maxImageLayerRef.current) {
      try {
        if (map.hasLayer(maxImageLayerRef.current)) {
          map.removeLayer(maxImageLayerRef.current);
        }
      } catch (e) {
        console.warn("Error removing max layer:", e);
      }
      maxImageLayerRef.current = null;
    }

    const refreshWeatherLayers = async () => {
      for (const name of Object.keys(WEATHER_LAYERS)) {
        try {
          const url = await fetchAllTiles(name);

          if (!url) {
            continue;
          }

          const cleanUrl = url.replace(/^'|'$/g, "");

          if (weatherLayersRef.current[name]) {
            weatherLayersRef.current[name].setUrl(cleanUrl);
          }

          WEATHER_LAYERS[name] = cleanUrl;
        } catch (err) {
          console.error(`Could not fetch layer: ${layer}`, err);
        }
      }
    };

    refreshWeatherLayers();

    const interval = setInterval(refreshWeatherLayers, 60000);

    return () => clearInterval(interval);
  }, [mapType]);

  // Apply/remove weather overlays when the set changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "zone") return;

    // remove unchecked layers
    Object.keys(weatherLayersRef.current).forEach((name) => {
      if (!activeWeatherLayers.includes(name)) {
        map.removeLayer(weatherLayersRef.current[name]);
        delete weatherLayersRef.current[name];
      }
    });

    // add newly checked layers
    activeWeatherLayers.forEach((name) => {
      if (!weatherLayersRef.current[name] && WEATHER_LAYERS[name]) {
        (async () => {
          try {
            const url = WEATHER_LAYERS[name];
            if (!url) return;

            const cleanUrl = url.replace(/^'|'$/g, "");

            const overlay = L.imageOverlay(
              cleanUrl,
              [
                [-90, -180],
                [90, 180],
              ],
              {
                opacity: 0.65,
              }
            ).addTo(map);

            weatherLayersRef.current[name] = overlay;
          } catch (err) {
            console.error(`Failed to add weather layer ${name}:`, err);
          }
        })();
      }
    });
  }, [activeWeatherLayers, mapType]);

  const toggleLayer = (layerName) => {
    setActiveWeatherLegend(layerName);
  };

  const toggleWeatherLayer = (name) => {
    setActiveWeatherLayers((prev) => {
      const next = prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name];

      if (next.length === 0) setActiveWeatherLegend(null);
      else if (!prev.includes(name)) setActiveWeatherLegend(name);

      return next;
    });
  };

  // zone map implementation:
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "zone") return;

    // Update zone sizes from riskSettings to apply changes instantly
    if (riskSettings) {
      ZONE_SIZE_US = riskSettings.zones.us;
      ZONE_SIZE_EUROPE = riskSettings.zones.europe;
      ZONE_SIZE_ALASKA = riskSettings.zones.alaska;
      ZONE_SIZE_HAWAII = riskSettings.zones.hawaii;
    }

    // remove weather layer in zone
    const layers = Object.values(weatherLayersRef.current);
    if (layers.length) layers.forEach((layer) => map.removeLayer(layer));
    weatherLayersRef.current = {};
    setActiveWeatherLayers((prev) => (prev.length ? [] : prev));

    if (zoneLayersRef.current) {
      map.removeLayer(zoneLayersRef.current);
    }
    const zoneLayer = L.layerGroup().addTo(map);
    zoneLayersRef.current = zoneLayer;

    // Zone grid helpers
    const zonePointMatrix = (maxLat, minLat, maxLon, minLon, size) => {
      zoneLayer.clearLayers();
      const points = [];
      for (let lat = minLat; lat <= maxLat; lat += size) {
        for (let lon = minLon; lon <= maxLon; lon += size) {
          points.push([lat, lon]);
        }
      }
      const radius = size / 2.0;

      points.forEach((point) => {
        const weatherCall = `https://api.openweathermap.org/data/2.5/weather?lat=${point[0]}&lon=${point[1]}&appid=${OPENWEATHER_API_KEY}`;
        fetch(weatherCall)
          .then((res) => res.json())
          .then((data) => {
            const temperatureK = data.main?.temp;
            const windSpeed = data.wind?.speed;
            const windGusts = data.wind?.gust;
            const precipitationType = data.weather?.[0]?.main;

            const riskCount = setRiskCounter(
              temperatureK,
              windSpeed,
              windGusts,
              precipitationType
            );
            const riskColor = setRiskColor(riskCount);

            L.polygon(
              [
                [point[0] - radius, point[1] + radius],
                [point[0] + radius, point[1] + radius],
                [point[0] + radius, point[1] - radius],
                [point[0] - radius, point[1] - radius],
              ],
              {
                fillColor: riskColor,
                fillOpacity: 0.25,
                stroke: false,
              }
            ).addTo(zoneLayer);
          });
      });
    };

    /**
     * Builds the 
     * @param {*} listofPoints a precomputed list of points to build the polygons off of
     * @param {*} degreeDistance How big the polygons should be. The higher the more coverage, but less accuracy
     */
    const zonePointMatrix2 = (listofPoints, degreeDistance) =>{
      zoneLayer.clearLayers();
      //calculate the radius based off the degree of distance
      const radius = degreeDistance/2;
      listofPoints.forEach(point =>{
        //call the weather at the point
        const weatherCall = `https://api.openweathermap.org/data/2.5/weather?lat=${point[0]}&lon=${point[1]}&appid=${OPENWEATHER_API_KEY}`;
        fetch(weatherCall)
          .then((res) => res.json())
          .then((data) => {
            //gather the readings for calculating risk
            const temperatureK = data.main?.temp;
            const windSpeed = data.wind?.speed;
            const windGusts = data.wind?.gust;
            const precipitationType = data.weather?.[0]?.main;
            //calculate the risk score 
            const riskCount = setRiskCounter(
              temperatureK,
              windSpeed,
              windGusts,
              precipitationType
            );
            //determine the risk color
            const riskColor = setRiskColor(riskCount);
            //build a polygon based off the radius. The color is assigned off the risk color
            L.polygon(
              [
                [point[0] - radius, point[1] + radius],
                [point[0] + radius, point[1] + radius],
                [point[0] + radius, point[1] - radius],
                [point[0] - radius, point[1] - radius],
              ],
              {
                fillColor: riskColor,
                fillOpacity: 0.25,
                //stroke: false,
              }
            ).addTo(zoneLayer);
          });
      })
    }
    /**
     * Helper function to build the route point matrix. Determines if a point is within a 
     * circle
     * @param {*} lat the lattiude of a point a circle is about to made
     * @param {*} lon the longitude of a point a circle is about to made
     * @param {*} listofCircles the current list of circles that existed up to this point. 
     * @param {*} radius the radius of circles being built (determined by isPointWithinCircle)
     * @returns a boolean if the circle is considered within another
     */
    const isPointWithinCircle = (lat, lon, listofCircles, radius) => {
      const radiusKm = radius / 1000; //convert m to km
      return listofCircles.some(([cLat, cLon]) => {
        const distance = distanceKmBetween(lat, lon, cLat, cLon);
        return distance <= radiusKm;
      });
    };

    //console.log("midpointsforZones:", midpointsRef);
    const routePointMatrix = (routePointsDict, circleRadius) => {
      let currentCircles = [];
      Object.values(routePointsDict).forEach((routepoint) => {
        const lat = routepoint[0];
        const lon = routepoint[1];

        //if routepoint is within a circle, than skip that point.
        if (!isPointWithinCircle(lat, lon, currentCircles, circleRadius)) {
          //add a valid circle to the list:
          currentCircles.push(routepoint);
          const weatherCall = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`;
          fetch(weatherCall)
            .then((res) => res.json())
            .then((data) => {
              const temperatureK = data.main?.temp;
              const windSpeed = data.wind?.speed;
              const windGusts = data.wind?.gust;
              const precipitationType = data.weather?.[0]?.main;

              const riskCount = setRiskCounter(
                temperatureK,
                windSpeed,
                windGusts,
                precipitationType
              );
              const riskColor = setRiskColor(riskCount);
              //build a circle at reach point
              L.circle(routepoint, {
                radius: circleRadius,
                fillColor: riskColor,
                color: riskColor,
              }).addTo(zoneLayer).bindPopup(`Risk Score: ${riskCount}<br>
                            Temperature: ${(temperatureK - 273.15).toFixed(
                              2
                            )} °C<br>
                            Wind Speed: ${windSpeed}<br>
                            Wind Gust: ${windGusts}<br>
                            Percipitation: ${precipitationType}<br>
                            `);
            });
        }
      });
    };
    const allRoutePoints = midpointsRef.current.flat();
    if (zoneArea == "None") {
      zoneLayer.clearLayers();
    }

    if (zoneArea == "US") {
      zoneLayer.clearLayers();
       //zonePointMatrix(49, 26, -67, -124, ZONE_SIZE_US);
        zonePointMatrix2(US_MAINLAND_LAND_POINTS_3_DEGREE,3);
        zonePointMatrix2(ALASKA_LAND_POINTS_10_DEGREE,10);
        //zonePointMatrix(29, 17, -179, -153, ZONE_SIZE_HAWAII);
        zonePointMatrix2(HAWAII_LAND_POINTS_10_DEGREE,10)
    }

    if (zoneArea == "Europe") {
      zoneLayer.clearLayers();
      zonePointMatrix(57, 35, 50, -11, ZONE_SIZE_EUROPE); // Europe
    }

    if (zoneArea == "Current Flights") {
      zoneLayer.clearLayers();
      routePointMatrix(allRoutePoints, 50000);
    }
    if (zoneArea == "North Africa") {
      zoneLayer.clearLayers();
      zonePointMatrix(38, 9, 60, -17, 5);
    }

    if (zoneArea == "South America") {
      zoneLayer.clearLayers();
      //northern region
      zonePointMatrix(12, -26, -34, -82, 10);
      // Southern regions
      zonePointMatrix(-30, -56, -50, -75, 10);
    }
    if (zoneArea == "Trans-Atlantic") {
      zoneLayer.clearLayers();

      // North Atlantic
      zonePointMatrix(70, 50, -10, -80, 10);

      // Central Atlantic
      zonePointMatrix(45, 40, -10, -70, 10);

      // South Atlantic
      zonePointMatrix(33, 10, -12, -97, 10);

      //South South Atlantic
      zonePointMatrix(1, -20, 15, -43, 10);
    }

    const interval = setInterval(() => {
      if (zoneArea == "None") {
        zoneLayer.clearLayers();
      }
      if (zoneArea == "US") {
        zoneLayer.clearLayers();
        //zonePointMatrix(49, 26, -67, -124, ZONE_SIZE_US);
        zonePointMatrix2(US_MAINLAND_LAND_POINTS_3_DEGREE,3);
        zonePointMatrix2(ALASKA_LAND_POINTS_10_DEGREE,10);
        //zonePointMatrix(29, 17, -179, -153, ZONE_SIZE_HAWAII);
        zonePointMatrix2(HAWAII_LAND_POINTS_10_DEGREE,10)
      }

      if (zoneArea == "Europe") {
        zoneLayer.clearLayers();
        zonePointMatrix(57, 35, 50, -11, ZONE_SIZE_EUROPE);
      }
      if (zoneArea == "North Africa") {
        zoneLayer.clearLayers();
        zonePointMatrix(38, 9, 60, -17, 5);
      }

      if (zoneArea == "South America") {
        zoneLayer.clearLayers();
        //northern region
        zonePointMatrix(12, -26, -34, -82, 10);
        // Southern regions
        zonePointMatrix(-30, -56, -50, -75, 10);
      }

      if (zoneArea == "Trans-Atlantic") {
      zoneLayer.clearLayers();

      // North Atlantic
      zonePointMatrix(70, 50, -10, -80, 10);

      // Central Atlantic
      zonePointMatrix(45, 40, -10, -70, 10);

      // South Atlantic
      zonePointMatrix(33, 10, -12, -97, 10);

      //South South Atlantic
      zonePointMatrix(1, -20, 15, -43, 10);
    }
    }, 300_000); // every 5 minutes

    const currentFlightZoneInterval= setInterval(() => {
       if (zoneArea == "Current Flights") {
        zoneLayer.clearLayers();
        routePointMatrix(allRoutePoints, 50000);
      }
    }, 93_000); //the filghts need to update first, then the zones should be built

        return () => {clearInterval(interval); 
                  clearInterval(currentFlightZoneInterval);
    }
  }, [mapType, zoneArea, riskSettings]);

  // max map implementation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "max") return;
    // remove weather layers
    const weatherLayers = Object.values(weatherLayersRef.current);
    if (weatherLayers.length)
      weatherLayers.forEach((layer) => map.removeLayer(layer));
    weatherLayersRef.current = {};
    setActiveWeatherLayers((prev) => (prev.length ? [] : prev));

    if (zoneLayersRef.current) {
      map.removeLayer(zoneLayersRef.current);
      zoneLayersRef.current = null;
    }

    const MaxMapReloadTime = 90_000; //time for the map to reload data. Set to 24hours later
    let listofGridReadings = {}; //{point, risk color}
    const size = 20;
    //implement a zone point matrix that reads the daily weather and adds it to maxImageLayer:
    const maxLayer = L.layerGroup().addTo(map);
    maxImageLayerRef.current = maxLayer;

    const zonePointMatrix = (maxLat, minLat, maxLon, minLon, size) => {
      //maxLayer.clearLayers();
      const points = [];
      for (let lat = minLat; lat <= maxLat; lat += size) {
        for (let lon = minLon; lon <= maxLon; lon += size) {
          points.push([lat, lon]);
        }
      }
      const radius = size / 2.0;
      maxLayer.clearLayers();
      points.forEach((point) => {
        //using open Weather's One call instead of the other call. Gives daily reads
        const weatherCall = `https://api.openweathermap.org/data/3.0/onecall?lat=${point[0]}&lon=${point[1]}&exclude=minutely,hourly,alerts&appid=${OPENWEATHER_API_KEY}`;
        fetch(weatherCall)
          .then((res) => res.json())
          .then((data) => {
            //Ensure handling if values are null.
            const temperatureK =
              (data.daily?.[0]?.temp?.morn +
                data.daily?.[0]?.temp?.day +
                data.daily?.[0]?.temp?.eve +
                data.daily?.[0]?.temp?.night) /
              4; //Average of all 4 temps.
            const windSpeed = data.daily?.[0].wind_speed;
            const windGusts = data.daily?.[0].wind_gust;
            const precipitationType = data.daily?.[0]?.weather?.[0]?.main; //no daily precipitation. Instead use condition

            const riskCount = setRiskCounter(
              temperatureK, //converted to C in the function
              windSpeed,
              windGusts,
              precipitationType
            );
            const riskColor = setRiskColor(riskCount);
            const riskBand =
              points > 11
                ? "High"
                : points >= 8
                ? "High/Medium"
                : points >= 4
                ? "Medium"
                : "Low/No";
            //each element is {[lat, lon], risk color}
            listofGridReadings[`${point[0]},${point[1]}`] = [riskColor, riskBand, riskCount,
                                                            (data.daily?.[0]?.temp?.morn - 273.15).toFixed(2),
                                                            (data.daily?.[0]?.temp?.day - 273.15).toFixed(2),
                                                            (data.daily?.[0]?.temp?.eve - 273.15).toFixed(2),
                                                            (data.daily?.[0]?.temp?.night - 273.15).toFixed(2),
                                                            windSpeed,windGusts, precipitationType];
            L.polygon(
              [
                [point[0] - radius, point[1] + radius],
                [point[0] + radius, point[1] + radius],
                [point[0] + radius, point[1] - radius],
                [point[0] - radius, point[1] - radius],
              ],
              {
                fillColor: riskColor,
                fillOpacity: 0.25,
                stroke: false,
              }
            ).bindPopup(`   
                        <span style="display:inline-block;background:${riskColor};width:10px;height:10px;border-radius:50%;
                                    border:1px solid #000;margin-left:6px;"
                        ></span>
                        <strong>Risk :</strong> ${riskBand} (score: ${riskCount})<br>
                        Morning Temperature: ${(data.daily?.[0]?.temp?.morn - 273.15).toFixed(2)} °C<br>
                        Day Temperature: ${(data.daily?.[0]?.temp?.day - 273.15).toFixed(2)} °C<br>
                        Evening Temperature: ${(data.daily?.[0]?.temp?.eve - 273.15).toFixed(2)} °C<br>
                        Night Temperature: ${(data.daily?.[0]?.temp?.night - 273.15).toFixed(2)} °C<br>
                        Wind Speed: ${windSpeed}<br>
                        Wind Gust: ${windGusts}<br>
                        Precipitation: ${precipitationType}<br>`
                        ).addTo(maxLayer);
          });
      });

      setTimeout(() => {
        if (Object.keys(listofGridReadings).length > 0) {
          localStorage.setItem(
            "latest layer",
            JSON.stringify(listofGridReadings)
          );
          console.log("Max map layer saved to cache");
        }
      }, 5000);
    };

    //helper function to create the grid from Cache
    const CacheGridMaker = (listofGridReadings, size) => {
      //check if the grid exists
      if (listofGridReadings) {
        //grid is reread as a json after it was stringified in local storage
        let grid = JSON.parse(listofGridReadings);
        Object.entries(grid).forEach(([point, 
                                            [color,riskBand, riskCount, 
                                              mornTemp, dayTemp, eveTemp, 
                                              nightTemp,windSpeed, windGusts,
                                                                 precipType]]) => {
          const [lat, lon] = point.split(",").map(Number);

          const radius = size / 2.0;
          L.polygon(
            [
              [lat - radius, lon + radius],
              [lat + radius, lon + radius],
              [lat + radius, lon - radius],
              [lat - radius, lon - radius],
            ],
            {
              fillColor: color,
              fillOpacity: 0.25,
              stroke: false,
            }
          ).bindPopup(`   
                        <span style="display:inline-block;background:${color};width:10px;height:10px;border-radius:50%;
                                    border:1px solid #000;margin-left:6px;"
                        ></span>
                        <strong>Risk :</strong> ${riskBand} (score: ${riskCount})<br>
                        Morning Temperature: ${mornTemp} °C<br>
                        Day Temperature: ${dayTemp} °C<br>
                        Evening Temperature: ${eveTemp} °C<br>
                        Night Temperature: ${nightTemp} °C<br>
                        Wind Speed: ${windSpeed}<br>
                        Wind Gust: ${windGusts}<br>
                        Precipitation: ${precipType}<br>`
                        ).addTo(maxLayer);
        });
        console.log("Grid created from cache");
      } else {
        console.log("list of points read from function call not found");
      }
    };

    //Put a layer in storage
    const lastUpdate = Number(localStorage.getItem("maxMapLastUpdate"));
    const now = Date.now();
    // const maxLayerInStorage= localStorage.setItem("layer", JSON.stringify(maxLayer));
    //if 24 hours past, or first time openeing, load the graph
    if (!lastUpdate || now - lastUpdate > MaxMapReloadTime) {
      listofGridReadings = {}; //reset the dictionary for a new layer
      zonePointMatrix(49, 26, -67, -124, size);
      maxImageLayerRef.current = null;
      console.log("Grid created from function call");
      localStorage.setItem("maxMapLastUpdate", now);
    } else {
      const cachedMaxMap = localStorage.getItem("latest layer");
      CacheGridMaker(cachedMaxMap, size);
    }

    return () => {
      map.removeLayer(maxLayer);
      if (maxImageLayerRef.current) {
        map.removeLayer(maxImageLayerRef.current);
        maxImageLayerRef.current = null;
        //console.log("Grid from functiopn call removed");
      }
    };
  }, [mapType]);

  const filteredPlanes = riskyPlanes.filter((p) =>
    flightFilter === "all"
      ? true
      : flightFilter === "air"
      ? p.status === "Airborne"
      : p.status === "On Ground"
  );

  const sortedPlanes = [...filteredPlanes].sort(comparePlane);
  const sortedAirports = [...riskyAirports].sort(compareAirport);

  const search = riskSearch.toLowerCase();

  const displayedPlanes = !search
    ? sortedPlanes
    : sortedPlanes.filter((p) => {
        const cs = (p.callsign || "").toString().toLowerCase();
        const region = (p.region || "").toString().toLowerCase();
        const dest = (p.destination || "").toString().toLowerCase();
        return (
          cs.includes(search) ||
          region.includes(search) ||
          dest.includes(search)
        );
      });

  const displayedAirports = !search
    ? sortedAirports
    : sortedAirports.filter((ap) => {
        const code = (ap.code || "").toString().toLowerCase();
        const name = (ap.name || "").toString().toLowerCase();
        return code.includes(search) || name.includes(search);
      });

  // Apply risk settings when they change
  useEffect(() => {
    if (!riskSettings) return;

    // Update global variables from settings
    TEMP_SAFE_MIN = riskSettings.temperature.safeMin;
    TEMP_SAFE_MAX = riskSettings.temperature.safeMax;
    TEMP_MEDIUM_MAX = riskSettings.temperature.mediumMax;
    TEMP_HIGH_COLD = riskSettings.temperature.high_cold;
    TEMP_HIGH_HOT = riskSettings.temperature.high_hot;

    WIND_LOW = riskSettings.wind.low;
    WIND_MEDIUM = riskSettings.wind.medium;
    WIND_HIGH = riskSettings.wind.mediumHigh;

    GUST_LOW = riskSettings.gust.low;
    GUST_MEDIUM = riskSettings.gust.medium;
    GUST_HIGH = riskSettings.gust.mediumHigh;

    RISK_WEIGHT_LOW = riskSettings.weights.low;
    RISK_WEIGHT_MEDIUM = riskSettings.weights.medium;
    RISK_WEIGHT_MEDIUM_HIGH = riskSettings.weights.mediumHigh;
    RISK_WEIGHT_HIGH = riskSettings.weights.high;

    // IN CASE NETJETS WANT TO EDIT THRESHOLD VALUES IN THE FUTURE
    //RISK_THRESHOLD_MEDIUM = riskSettings.thresholds.medium;
    //RISK_THRESHOLD_MEDIUM_HIGH = riskSettings.thresholds.mediumHigh;
    //RISK_THRESHOLD_HIGH = riskSettings.thresholds.high;

    ZONE_SIZE_US = riskSettings.zones.us;
    ZONE_SIZE_EUROPE = riskSettings.zones.europe;
    ZONE_SIZE_ALASKA = riskSettings.zones.alaska;
    ZONE_SIZE_HAWAII = riskSettings.zones.hawaii;

    aheadRiskCache.clear();

    console.log("Risk settings updated:", riskSettings);
  }, [riskSettings]);

  // Update verified airports' risk data periodically
  useEffect(() => {
    const updateVerifiedAirportsRisk = async () => {
      if (mapTransitioningRef.current) return;

      const markers = verifiedAirportMarkersRef.current;
      const map = mapRef.current;

      if (!map || Object.keys(markers).length === 0) return;

      for (const [icaoCode, marker] of Object.entries(markers)) {
        try {
          if (!map.hasLayer(marker)) continue;

          const pos = marker.getLatLng();
          const { color, band, points } = await getRiskAtPoint(
            pos.lat,
            pos.lng
          );

          marker.setIcon(makeairportIcon(color));

          setVerifiedAirports((prev) => {
            const next = new Map(prev);
            const existing = next.get(icaoCode);
            if (existing) {
              next.set(icaoCode, {
                ...existing,
                riskColor: color,
                riskBand: band,
                riskPoints: points,
              });
            }
            return next;
          });

          const airport = verifiedAirports.get(icaoCode);
          if (airport) {
            const popupContent = `
              <div style="font-family:Arial, sans-serif; line-height:1.4;">
                <strong>${airport.code}</strong><br>
                ${airport.name}<br>
                <div style="margin-top:6px;">
                  <strong>Risk:</strong> ${band} (score: ${points})
                  <span style="
                    display:inline-block;width:12px;height:12px;border-radius:50%;
                    background-color:${color};border:1px solid #000;margin-left:6px;
                    vertical-align:middle;
                  "></span>
                </div>
                <div style="margin-top:6px;font-size:12px;color:#666;">
                  <em>Verified destination airport</em>
                </div>
              </div>
            `;
            marker.setPopupContent(popupContent);
          }
        } catch (error) {
          console.warn(`Error updating verified airport ${icaoCode}:`, error);
        }
      }
    };

    if (Object.keys(verifiedAirportMarkersRef.current).length > 0) {
      updateVerifiedAirportsRisk();
    }

    const interval = setInterval(updateVerifiedAirportsRisk, 90_000);

    return () => clearInterval(interval);
  }, []);

  // HTML for the entire map and all buttons and overlays
  return (
    <div className="map-container">
      <div id="map" ref={mapDivRef} />

      {/* Map type buttons */}
      <div className="map-type-buttons">
        <button
          className={`map-type-button ${
            mapType === "satellite" ? "active" : ""
          }`}
          onClick={() => setMapType("satellite")}
        >
          Satellite
        </button>
        <button
          className={`map-type-button ${mapType === "zone" ? "active" : ""}`}
          onClick={() => setMapType("zone")}
        >
          Zone
        </button>
        <button
          className={`map-type-button ${mapType === "max" ? "active" : ""}`}
          onClick={() => setMapType("max")}
        >
          Max
        </button>
      </div>

      {/* Risk alert */}
      {hasRisky && (
        <div
          className="risk-alert"
          title="Click to view risky flights"
          onClick={() => setShowRiskPanel(true)}
        >
          ⚠️ Weather risk detected
        </div>
      )}

      {/* Zone map with weather controls added */}
      {mapType === "zone" && (
        <div className="zone-controls">
          <label>
            <div className="filter-label">Select the area to build a zone</div>
            <select
              value={zoneArea}
              onChange={(selected) => setZoneArea(selected.target.value)}
            >
              <option value="None">None</option>
              <option value="US">United States</option>
              <option value="Europe">Europe</option>
              <option value="North Africa">North Africa</option>
              <option value="Trans-Atlantic">Trans Atlantic Ocean</option>
              <option value="South America"> South America</option>
              <option value="Current Flights">Current Flights</option>
            </select>
          </label>

          {/* Weather layer toggles */}
          <div className="weather-controls-inline">
            <div
              className="filter-label"
              style={{ marginTop: "16px", marginBottom: "8px" }}
            >
              Weather Overlays
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("precipitation")}
                  onChange={() => toggleWeatherLayer("precipitation")}
                />
                Precipitation
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("clouds")}
                  onChange={() => toggleWeatherLayer("clouds")}
                />
                Clouds
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("wind")}
                  onChange={() => toggleWeatherLayer("wind")}
                />
                Wind
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("temp")}
                  onChange={() => toggleWeatherLayer("temp")}
                />
                Temperature
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("pressure")}
                  onChange={() => toggleWeatherLayer("pressure")}
                />
                Pressure
              </label>
            </div>
          </div>
        </div>
      )}

      {showRiskPanel && (
        <div className="risk-panel">
          <div className="risk-panel-header">
            <strong>Risk Alerts</strong>
            <button
              className="risk-close"
              onClick={() => setShowRiskPanel(false)}
            >
              ✕
            </button>
          </div>

          <div className="risk-search-wrapper">
            <input
              type="text"
              className="risk-search-input"
              placeholder="Search"
              value={riskSearch}
              onChange={(e) => setRiskSearch(e.target.value)}
            />
          </div>

          {/* Tabs */}
          <div className="risk-tabs">
            <button
              className={panelTab === "all" ? "tab active" : "tab"}
              onClick={() => setPanelTab("all")}
            >
              All
            </button>
            <button
              className={panelTab === "planes" ? "tab active" : "tab"}
              onClick={() => setPanelTab("planes")}
            >
              Flights
            </button>
            <button
              className={panelTab === "airports" ? "tab active" : "tab"}
              onClick={() => setPanelTab("airports")}
            >
              Airports
            </button>
          </div>

          {panelTab === "planes" && (
            <div className="risk-subtabs">
              <button
                className={flightFilter === "all" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("all")}
              >
                All
              </button>
              <button
                className={flightFilter === "air" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("air")}
              >
                Airborne
              </button>
              <button
                className={flightFilter === "ground" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("ground")}
              >
                Grounded
              </button>
            </div>
          )}

          <div className="risk-list">
            {/* Flights */}
            {(panelTab === "all" || panelTab === "planes") &&
              (displayedPlanes.length ? (
                displayedPlanes.map((p) => (
                  <div key={p.icao24} className="risk-card">
                    <div
                      className="risk-chip"
                      style={{ backgroundColor: p.riskColor }}
                    />
                    <div className="risk-info">
                      <div className="risk-line-1">
                        <strong>{p.callsign}</strong> • {p.riskBand} (score{" "}
                        {p.riskPoints})
                      </div>
                      <div className="risk-line-2">
                        Dest: {p.destination} • {p.status} • Alt:{" "}
                        {p.altitude_ft ? `${p.altitude_ft} ft` : "—"} • Speed:{" "}
                        {p.speed_kts ? `${p.speed_kts} kts` : "—"}
                      </div>
                      <div className="risk-line-3">
                        {p.riskEtaTs ? (
                          <>
                            Weather risk estimated at{" "}
                            {new Date(p.riskEtaTs).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}
                            {p.riskEtaKm ? (
                              <> (≈{p.riskEtaKm} km ahead)</>
                            ) : null}
                          </>
                        ) : (
                          <>
                            Weather risk estimated at{" "}
                            {new Date(p.riskTs).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}{" "}
                            (current)
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      className="zoom-btn"
                      onClick={() => {
                        setShowRiskPanel(false);
                        zoomToPlane(p.icao24);
                      }}
                    >
                      Zoom
                    </button>
                  </div>
                ))
              ) : (
                <div className="risk-empty">No risky flights.</div>
              ))}

            {/* Airports */}
            {(panelTab === "all" || panelTab === "airports") &&
              (displayedAirports.length ? (
                displayedAirports.map((a) => (
                  <div key={a.code} className="risk-card">
                    <div
                      className="risk-chip"
                      style={{ backgroundColor: a.riskColor }}
                    />
                    <div className="risk-info">
                      <div className="risk-line-1">
                        <strong>{a.code}</strong> • {a.riskBand} (score{" "}
                        {a.riskPoints})
                      </div>
                      <div className="risk-line-2">{a.name}</div>
                      <div className="risk-line-3">
                        Airport risk — updated from live weather
                      </div>
                    </div>
                    <button
                      className="zoom-btn"
                      onClick={() => zoomToAirport(a.code)}
                    >
                      Zoom
                    </button>
                  </div>
                ))
              ) : (
                <div className="risk-empty">No risky airports.</div>
              ))}
          </div>
        </div>
      )}

      {/* Weather legend */}
      {activeWeatherLegend && (
        <div className="weather-legend">
          <strong style={{ fontSize: "14px" }}>
            {activeWeatherLegend.charAt(0).toUpperCase() +
              activeWeatherLegend.slice(1)}{" "}
            Legend
          </strong>

          {activeWeatherLegend === "precipitation" && (
            <>
              <div className="legend-row">
                <span className="box precip-strong"></span> Heavy
              </div>
              <div className="legend-row">
                <span className="box precip-medium"></span> Moderate
              </div>
              <div className="legend-row">
                <span className="box precip-light"></span> Light
              </div>
            </>
          )}

          {activeWeatherLegend === "clouds" && (
            <>
              <div className="legend-row">
                <span className="box cloud-thick"></span> Thick Clouds
              </div>
              <div className="legend-row">
                <span className="box cloud-light"></span> Light Clouds
              </div>
            </>
          )}

          {activeWeatherLegend === "wind" && (
            <>
              <div className="legend-row">
                <span className="box wind-strong"></span> Strong
              </div>
              <div className="legend-row">
                <span className="box wind-moderate"></span> Moderate
              </div>
              <div className="legend-row">
                <span className="box wind-light"></span> Light
              </div>
            </>
          )}

          {activeWeatherLegend === "temp" && (
            <>
              <div className="legend-row">
                <span className="box temp-hot"></span> Hot
              </div>
              <div className="legend-row">
                <span className="box temp-warm"></span> Warm
              </div>
              <div className="legend-row">
                <span className="box temp-cold"></span> Cold
              </div>
            </>
          )}

          {activeWeatherLegend === "pressure" && (
            <>
              <div className="legend-row">
                <span className="box pressure-high"></span> High
              </div>
              <div className="legend-row">
                <span className="box pressure-low"></span> Low
              </div>
            </>
          )}
        </div>
      )}

      {/* Atlas drawer (static legend for now) */}
      <div className={`atlas ${isOpen ? "open" : ""}`}>
        <div className="atlas-content">
          <h3 className="atlas-title">Atlas</h3>
          <div className="risk-levels">
            <div className="risk-item">
              <div className="risk-color high"></div>
              <span className="risk-label">High Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color high-medium"></div>
              <span className="risk-label">High/Medium Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color medium"></div>
              <span className="risk-label">Medium Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color low"></div>
              <span className="risk-label">Low/No Risk</span>
            </div>
          </div>
        </div>
        <div className="toggle-handle" onClick={() => setIsOpen(!isOpen)}>
          <span className="arrow">{isOpen ? "‹" : "›"}</span>
        </div>
      </div>
    </div>
  );
}
