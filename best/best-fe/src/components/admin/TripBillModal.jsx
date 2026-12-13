import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Printer,
  Download,
  Image as ImageIcon,
  Car,
  User,
  MapPin,
  Calculator,
  Check,
  Phone,
  Building2,
  Compass,
  Gauge,
  Receipt,
  Calendar,
  Clock,
  ShieldCheck,
  Eye,
  Edit3,
  ArrowRight,
  ArrowLeft,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { downloadVectorBillPdf, downloadVectorBillImage, numberToWords } from '../../utils/billPdfGenerator';
import { NITHAM_LOGO_BASE64 } from '../../assets/logoBase64';

export default function TripBillModal({ isOpen, onClose, booking, settings, cars = [] }) {
  const billRef = useRef(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [downloadImageSuccess, setDownloadImageSuccess] = useState(false);

  // Mobile responsiveness controls
  const [mobileTab, setMobileTab] = useState('form'); // 'form' | 'preview'
  const [mobileFit, setMobileFit] = useState(true);   // true = scale to fit phone screen

  // Form State initialized from booking (or defaults)
  const [billData, setBillData] = useState({
    billNo: `NTT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    date: new Date().toLocaleDateString('en-GB'), // DD/MM/YYYY
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    tripType: 'Outstation Round Trip',
    cabServiceName: 'Nithamudayar Tours & Travels Pvt Ltd',
    customerName: '',
    phone: '',
    fromLocation: '',
    toLocation: '',
    vehicleNo: '',
    vehicleModel: 'Toyota Innova Crysta',
    driverName: '',
    driverPhone: '+91 96261 16405',
    openingKm: 14500,
    closingKm: 14850,
    distanceKm: 350,
    ratePerKm: 22,
    driverBataDays: 1,
    driverBata: 600,
    dailyRentDays: "",
    dailyRentRate: "",
    nightBataDays: "",
    nightBataRate: 400,
    waitingDetails: '0 hrs',
    waitingAmt: "",
    tollCharges: "",
    parkingCharges: "",
    tollParking: "",
    hillCharges: "",
    hillChargesDetails: "Hill Station / Ghat Road",
    hourChargesHrs: "",
    hourChargesRate: "",
    hourChargesTotal: "",
    permitAmt: "",
    advancePaid: "",
    paymentMode: 'UPI', // 'UPI' | 'Cash' | 'Bank'
    upiId: '9894116405@pthdfc'
  });

  // Automatically update bill data when booking changes
  useEffect(() => {
    if (booking) {
      let initialRate = 14;
      let initialBata = 400;
      let initialKm = 250;
      let initialDailyRent = 2500;
      const vName = (booking.vehicle || '').toLowerCase();

      if (vName.includes('suv') || vName.includes('ertiga') || vName.includes('carens')) {
        initialRate = 19;
        initialBata = 500;
        initialKm = 300;
        initialDailyRent = 3000;
      } else if (vName.includes('innova') || vName.includes('crysta')) {
        initialRate = 22;
        initialBata = 600;
        initialKm = 350;
        initialDailyRent = 3800;
      } else if (vName.includes('tempo') || vName.includes('traveller')) {
        initialRate = 25;
        initialBata = 700;
        initialKm = 300;
        initialDailyRent = 5000;
      } else if (vName.includes('urbania')) {
        initialRate = 33;
        initialBata = 800;
        initialKm = 300;
        initialDailyRent = 7000;
      }

      if (cars && cars.length > 0) {
        const matched = cars.find(c => (c.name || '').toLowerCase().includes(vName) || vName.includes((c.name || '').toLowerCase()));
        if (matched?.desc) {
          const match = matched.desc.match(/base rent:\s*([^\n\r]+)/i);
          if (match && match[1]) {
            const parsed = Number(match[1].replace(/[^0-9.]/g, ''));
            if (parsed > 0) initialDailyRent = parsed;
          }
        }
      }

      const opKm = 14500;
      const clKm = opKm + initialKm;

      setBillData(prev => ({
        ...prev,
        billNo: booking.id ? `NTT-${new Date().getFullYear()}-${String(booking.id).padStart(4, '0')}` : prev.billNo,
        customerName: booking.name || '',
        phone: booking.phone || '',
        fromLocation: booking.fromLocation || '',
        toLocation: booking.toLocation || '',
        vehicleNo: booking.vehicleNo ? booking.vehicleNo.toUpperCase() : (prev.vehicleNo ? prev.vehicleNo.toUpperCase() : ''),
        vehicleModel: booking.vehicle || 'Toyota Innova Crysta',
        openingKm: opKm,
        closingKm: clKm,
        distanceKm: initialKm,
        ratePerKm: initialRate,
        driverBata: initialBata,
        dailyRentDays: prev.dailyRentDays || 0,
        dailyRentRate: initialDailyRent,
        tripType: booking.packageType || 'Outstation Round Trip',
        cabServiceName: settings?.name && settings.name !== 'admin' ? settings.name : 'Nithamudayar Tours & Travels Pvt Ltd'
      }));
    }
  }, [booking, settings, cars]);

  // Real-time Calculations
  const distanceFare = (Number(billData.distanceKm) || 0) * (Number(billData.ratePerKm) || 0);
  const dailyRentTotal = (Number(billData.dailyRentDays) || 0) * (Number(billData.dailyRentRate) || 0);
  const totalBata = (Number(billData.driverBataDays) || 1) * (Number(billData.driverBata) || 0);
  const nightBata = (Number(billData.nightBataDays) || 0) * (Number(billData.nightBataRate) || 0);
  const waitingAmt = Number(billData.waitingAmt) || 0;
  const tollAmt = Number(billData.tollCharges) || (billData.tollParking ? Number(billData.tollParking) : 0);
  const parkingAmt = Number(billData.parkingCharges) || 0;
  const hillCharges = Number(billData.hillCharges) || 0;
  const hourChargesHrs = Number(billData.hourChargesHrs) || 0;
  const hourChargesRate = Number(billData.hourChargesRate) || 0;
  const hourChargesAmt = billData.hourChargesTotal !== "" && billData.hourChargesTotal !== undefined
    ? Number(billData.hourChargesTotal) || 0
    : (hourChargesHrs * hourChargesRate);
  const permitAmt = Number(billData.permitAmt) || 0;
  const totalFare = distanceFare + dailyRentTotal + totalBata + nightBata + waitingAmt + tollAmt + parkingAmt + permitAmt + hillCharges + hourChargesAmt;
  const advance = Number(billData.advancePaid) || 0;
  const balanceAmount = Math.max(0, totalFare - advance);

  const handleInputChange = (field, value) => {
    let processedValue = value;
    if (field === 'vehicleNo' && typeof value === 'string') {
      processedValue = value.toUpperCase();
    }
    setBillData(prev => {
      const updated = { ...prev, [field]: processedValue };
      // Sync distance if opening or closing KM edited
      if (field === 'openingKm' || field === 'closingKm') {
        const op = Number(field === 'openingKm' ? value : prev.openingKm) || 0;
        const cl = Number(field === 'closingKm' ? value : prev.closingKm) || 0;
        updated.distanceKm = Math.max(0, cl - op);
      } else if (field === 'distanceKm') {
        const op = Number(prev.openingKm) || 0;
        const dist = Number(value) || 0;
        updated.closingKm = op + dist;
      } else if (field === 'hourChargesHrs' || field === 'hourChargesRate') {
        const hrs = Number(field === 'hourChargesHrs' ? value : prev.hourChargesHrs) || 0;
        const rate = Number(field === 'hourChargesRate' ? value : prev.hourChargesRate) || 0;
        if (hrs > 0 && rate > 0) {
          updated.hourChargesTotal = hrs * rate;
        } else if (value === '') {
          if (field === 'hourChargesHrs' && !prev.hourChargesRate) updated.hourChargesTotal = '';
          if (field === 'hourChargesRate' && !prev.hourChargesHrs) updated.hourChargesTotal = '';
        }
      } else if (field === 'hourChargesTotal') {
        const total = Number(value) || 0;
        const hrs = Number(prev.hourChargesHrs) || 0;
        if (hrs > 0 && total > 0) {
          updated.hourChargesRate = Math.round(total / hrs);
        }
      }
      return updated;
    });
  };

  // Direct Vector PDF Download
  const handleDownloadPdf = () => {
    setIsGeneratingPdf(true);
    try {
      downloadVectorBillPdf(
        billData,
        {
          distanceFare,
          dailyRentTotal,
          totalBata,
          nightBata,
          waitingAmt,
          tollAmt,
          parkingAmt,
          permitAmt,
          hillCharges,
          hourChargesHrs,
          hourChargesRate,
          hourChargesAmt,
          totalFare,
          advance,
          balanceAmount
        },
        settings
      );
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('Error generating vector PDF:', err);
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Direct High-Resolution Vector Image (PNG) Download (Ultra-sharp & perfect for WhatsApp sharing)
  const handleDownloadImage = async () => {
    setIsGeneratingImage(true);
    try {
      await downloadVectorBillImage(
        billData,
        {
          distanceFare,
          dailyRentTotal,
          totalBata,
          nightBata,
          waitingAmt,
          tollAmt,
          parkingAmt,
          permitAmt,
          hillCharges,
          hourChargesHrs,
          hourChargesRate,
          hourChargesAmt,
          totalFare,
          advance,
          balanceAmount
        },
        settings
      );
      setDownloadImageSuccess(true);
      setTimeout(() => setDownloadImageSuccess(false), 3000);
    } catch (err) {
      console.error('Error generating bill image:', err);
      alert('Failed to generate image. Please try downloading PDF instead.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 md:p-6 bg-black/80 backdrop-blur-xs overflow-hidden">

          {/* Printable CSS Hook */}
          <style dangerouslySetInnerHTML={{
            __html: `
              @media print {
                body * { visibility: hidden !important; }
                #printable-bill, #printable-bill * { visibility: visible !important; }
                #printable-bill {
                  position: fixed !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 8mm !important;
                  box-shadow: none !important;
                  border: none !important;
                }
              }
            `
          }} />

          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className="bg-[#0B1138] border-0 sm:border border-[#E8C148]/40 sm:rounded-3xl w-full max-w-7xl h-full sm:h-auto sm:max-h-[96vh] shadow-2xl flex flex-col overflow-hidden text-white"
          >
            {/* Top Modal Navigation Header */}
            <div className="p-3.5 sm:p-5 border-b border-white/10 bg-[#0f1426] shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E8C148]/20 text-[#E8C148] flex items-center justify-center font-bold shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-lg font-bold font-heading text-white flex items-center gap-1.5 sm:gap-2">
                      <span>Trip Duty Slip & Invoice</span>
                      <span className="text-[9px] sm:text-[10px] bg-[#E8C148]/20 text-[#E8C148] px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">Official</span>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-neutral-400 truncate max-w-[200px] sm:max-w-none">
                      Nithamudayar Tours & Travels Pvt Ltd • Travel Bill
                    </p>
                  </div>
                </div>

                {/* Desktop Action Buttons (hidden on mobile header, placed in sticky bottom bar on mobile) */}
                <div className="hidden lg:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="bg-[#10194E] hover:bg-[#252c54] text-[#E8C148] border border-[#E8C148]/40 py-2 px-3 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                    title="Print or Save as PDF via browser"
                  >
                    <Printer className="w-4 h-4 text-[#E8C148]" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    disabled={isGeneratingImage}
                    className="bg-[#10194E] hover:bg-[#252c54] text-[#E8C148] border border-[#E8C148]/40 py-2 px-3 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors disabled:opacity-50"
                    title="Download high-resolution PNG image (ideal for WhatsApp)"
                  >
                    {downloadImageSuccess ? <Check className="w-4 h-4 text-emerald-400" /> : <ImageIcon className="w-4 h-4 text-[#E8C148]" />}
                    <span>{isGeneratingImage ? 'Capturing...' : downloadImageSuccess ? 'Saved Image!' : 'Download Image'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="bg-[#10194E] hover:bg-[#252c54] text-[#E8C148] border border-[#E8C148]/40 py-2 px-3 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50 transition-colors"
                    title="Download razor-sharp vector PDF"
                  >
                    {downloadSuccess ? <Check className="w-4 h-4 text-white" /> : <Download className="w-4 h-4" />}
                    <span>{isGeneratingPdf ? 'Generating...' : downloadSuccess ? 'Downloaded!' : 'Download Official PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors ml-1 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mobile Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="lg:hidden p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile View Tab Switcher (Visible only on screens below lg) */}
              <div className="flex lg:hidden w-full bg-[#0B1138] p-1 rounded-xl border border-white/10 mt-3">
                <button
                  type="button"
                  onClick={() => setMobileTab('form')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${mobileTab === 'form'
                    ? 'bg-[#E8C148] text-neutral-900 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>1. Trip Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('preview')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${mobileTab === 'preview'
                    ? 'bg-[#E8C148] text-neutral-900 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                    }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>2. Bill Preview</span>
                </button>
              </div>
            </div>

            {/* Modal Body: Left Inputs (5 Cols on Desktop), Right Preview (7 Cols on Desktop) */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 bg-[#0B1138]">

              {/* LEFT COLUMN: Input Controls */}
              <div className={`${mobileTab === 'form' ? 'block' : 'hidden'} lg:block lg:col-span-5 space-y-4 text-xs`}>

                {/* 1. Trip Meta Box */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Invoice & Trip Nature
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">Step 1</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Bill / Invoice No.</label>
                      <input
                        type="text"
                        value={billData.billNo}
                        onChange={(e) => handleInputChange('billNo', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Trip Type</label>
                      <select
                        value={billData.tripType}
                        onChange={(e) => {
                          const tVal = e.target.value;
                          handleInputChange('tripType', tVal);
                          if (tVal === 'Daily Base Rental' && Number(billData.dailyRentDays) === 0) {
                            handleInputChange('dailyRentDays', 1);
                          }
                        }}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                      >
                        <option value="Outstation Round Trip">Outstation Round Trip</option>
                        <option value="Daily Base Rental">Daily Base Rental</option>
                        <option value="One Way Drop">One Way Drop</option>
                        <option value="Local Package (8hr / 80km)">Local Package</option>
                        <option value="Airport Pickup / Drop">Airport Pickup / Drop</option>
                        <option value="TamilNadu Temple Tour">Temple Pilgrimage Tour</option>
                        <option value="Hill Station Tour">Hill Station Tour</option>
                        <option value="Corporate Fleet Trip">Corporate Fleet Trip</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Invoice Date</label>
                      <input
                        type="text"
                        value={billData.date}
                        onChange={(e) => handleInputChange('date', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Time</label>
                      <input
                        type="text"
                        value={billData.time}
                        onChange={(e) => handleInputChange('time', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Customer & Route Information */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      Passenger & Journey Route
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">Step 2</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Customer Name</label>
                      <input
                        type="text"
                        value={billData.customerName}
                        onChange={(e) => handleInputChange('customerName', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none font-semibold"
                        placeholder="e.g. Murugan Swamy"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Phone Number</label>
                      <input
                        type="text"
                        value={billData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Pickup Location</label>
                      <input
                        type="text"
                        value={billData.fromLocation}
                        onChange={(e) => handleInputChange('fromLocation', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        placeholder="e.g. Madurai Meenakshi Temple"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Drop / Route</label>
                      <input
                        type="text"
                        value={billData.toLocation}
                        onChange={(e) => handleInputChange('toLocation', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        placeholder="e.g. Rameswaram Temple"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Vehicle & Chauffeur Particulars */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5" />
                      Vehicle & Chauffeur Details
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">Step 3</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Vehicle Model</label>
                      <select
                        value={billData.vehicleModel}
                        onChange={(e) => {
                          const val = e.target.value;
                          let r = 14, b = 400, km = 250, dr = 2500;
                          if (val.includes('SUV')) { r = 19; b = 500; km = 300; dr = 3000; }
                          else if (val.includes('Innova')) { r = 22; b = 600; km = 350; dr = 3800; }
                          else if (val.includes('Tempo')) { r = 25; b = 700; km = 300; dr = 5000; }
                          else if (val.includes('Urbania')) { r = 33; b = 800; km = 300; dr = 7000; }

                          if (cars && cars.length > 0) {
                            const matched = cars.find(c => (c.name || '').toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes((c.name || '').toLowerCase()));
                            if (matched?.desc) {
                              const baseMatch = matched.desc.match(/base rent:\s*([^\n\r]+)/i);
                              if (baseMatch && baseMatch[1]) {
                                const parsed = Number(baseMatch[1].replace(/[^0-9.]/g, ''));
                                if (parsed > 0) dr = parsed;
                              }
                            }
                          }

                          setBillData(prev => ({
                            ...prev,
                            vehicleModel: val,
                            ratePerKm: r,
                            driverBata: b,
                            distanceKm: km,
                            closingKm: Number(prev.openingKm) + km,
                            dailyRentRate: (prev.dailyRentRate === 0 || !prev.dailyRentDays) ? dr : prev.dailyRentRate
                          }));
                        }}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                      >
                        <option value="Sedan (Dzire / Etios)">Sedan (Dzire/Etios) - ₹14/km</option>
                        <option value="SUV (Ertiga / Marazzo)">SUV (Ertiga/Marazzo) - ₹19/km</option>
                        <option value="Toyota Innova Crysta">Innova Crysta - ₹22/km</option>
                        <option value="Tempo Traveller (14-Seater)">Tempo Traveller - ₹25/km</option>
                        <option value="Force Urbania Luxury Van">Force Urbania - ₹33/km</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Vehicle Number</label>
                      <input
                        type="text"
                        value={billData.vehicleNo || ''}
                        onChange={(e) => handleInputChange('vehicleNo', e.target.value.toUpperCase())}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none font-mono uppercase"
                        style={{ textTransform: 'uppercase' }}
                        placeholder="e.g. TN 49 AB 2026"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Driver Name</label>
                      <input
                        type="text"
                        value={billData.driverName}
                        onChange={(e) => handleInputChange('driverName', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        placeholder="e.g. S. Murugesan"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Driver Mobile No.</label>
                      <input
                        type="text"
                        value={billData.driverPhone}
                        onChange={(e) => handleInputChange('driverPhone', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        placeholder="+91 96261 16405"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Odometer / Meter Duty Log & Rates */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5" />
                      Duty Slip Odometer Readings & Rates
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">Step 4</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Opening KM</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.openingKm}
                        onChange={(e) => handleInputChange('openingKm', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Closing KM</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.closingKm}
                        onChange={(e) => handleInputChange('closingKm', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Total Run</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.distanceKm}
                        onChange={(e) => handleInputChange('distanceKm', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Rate / KM (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.ratePerKm}
                        onChange={(e) => handleInputChange('ratePerKm', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Driver Bata (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.driverBata}
                        onChange={(e) => handleInputChange('driverBata', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate">Duty Days</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.driverBataDays}
                        onChange={(e) => handleInputChange('driverBataDays', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                  </div>

                  {/* Night Halting Bata Input Option */}
                  <div className="pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-neutral-300 text-[11px] font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#E8C148]" />
                        Night Halting Bata (10 PM to 6 AM)
                      </label>
                      {nightBata > 0 ? (
                        <span className="text-[10px] text-[#E8C148] font-mono font-bold bg-[#E8C148]/20 px-2 py-0.5 rounded">
                          Total: ₹{nightBata.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-mono">
                          (No value • Not on bill)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Night(s) Count</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={billData.nightBataDays ?? 0}
                          onChange={(e) => handleInputChange('nightBataDays', e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Rate / Night (₹)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={billData.nightBataRate ?? 400}
                          onChange={(e) => handleInputChange('nightBataRate', e.target.value)}
                          placeholder="400"
                          className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Direct Value (₹)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={nightBata || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '' || Number(val) === 0) {
                              handleInputChange('nightBataDays', 0);
                            } else {
                              handleInputChange('nightBataDays', 1);
                              handleInputChange('nightBataRate', val);
                            }
                          }}
                          placeholder="0"
                          className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-[#E8C148] font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. Daily Base Rent (Vehicle Rental) Section */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5" />
                      Daily Base Rent (Vehicle Rental)
                    </span>
                    <div className="flex items-center gap-2">
                      {dailyRentTotal > 0 ? (
                        <span className="text-[10px] text-[#E8C148] font-mono font-bold bg-[#E8C148]/20 border border-[#E8C148]/40 px-2 py-0.5 rounded">
                          Total: ₹{dailyRentTotal.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-mono">
                          (Optional • Not on bill)
                        </span>
                      )}
                      <span className="text-[10px] text-neutral-400 font-mono">Step 5</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Rent Days</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={billData.dailyRentDays ?? 0}
                        onChange={(e) => handleInputChange('dailyRentDays', Math.max(0, Number(e.target.value) || 0))}
                        placeholder="0"
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Daily Price / Rate (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={billData.dailyRentRate ?? ''}
                        onChange={(e) => handleInputChange('dailyRentRate', e.target.value)}
                        placeholder="3500"
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none font-bold"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Total Rent Amount (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={dailyRentTotal || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || Number(val) === 0) {
                            handleInputChange('dailyRentDays', 0);
                          } else {
                            const currentDays = Number(billData.dailyRentDays) > 0 ? Number(billData.dailyRentDays) : 1;
                            handleInputChange('dailyRentDays', currentDays);
                            handleInputChange('dailyRentRate', Math.round(Number(val) / currentDays));
                          }
                        }}
                        placeholder="0"
                        className="w-full bg-[#0B1138] border border-[#E8C148]/40 rounded-lg px-2.5 py-2 text-[#E8C148] font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                      />
                    </div>
                  </div>


                </div>

                {/* 6. Additional Charges & Settlement */}
                <div className="bg-[#10194E] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3.5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C148] flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5" />
                      Additional Charges & Settlement
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">Step 6</span>
                  </div>

                  {/* 1. Hill Charges Option (Manual Typing) */}
                  <div className="bg-[#0B1138] border border-white/10 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-neutral-300 text-xs font-bold flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-[#E8C148]" />
                        Hill Charges (Ghat Road / Hill Station)
                      </label>
                      {hillCharges > 0 ? (
                        <span className="text-[10px] text-[#E8C148] font-mono font-bold bg-[#E8C148]/20 border border-[#E8C148]/40 px-2 py-0.5 rounded">
                          Total: ₹{hillCharges.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-mono">
                          (Optional • Manual)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Hill Charges Amount (₹)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={billData.hillCharges || ''}
                          onChange={(e) => handleInputChange('hillCharges', e.target.value)}
                          placeholder="e.g. 500"
                          className="w-full bg-[#10194E] border border-white/15 rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Hill Route / Notes</label>
                        <input
                          type="text"
                          value={billData.hillChargesDetails || ''}
                          onChange={(e) => handleInputChange('hillChargesDetails', e.target.value)}
                          placeholder="e.g. Kodaikanal / Ooty Ghat Road"
                          className="w-full bg-[#10194E] border border-white/15 rounded-lg px-2.5 py-2 text-white text-xs focus:border-[#E8C148] outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. Hour Charges Option (Hours & Price Manually Typed) */}
                  <div className="bg-[#0B1138] border border-white/10 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-neutral-300 text-xs font-bold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#E8C148]" />
                        Hour Charges (Extra Hours / Waiting)
                      </label>
                      {hourChargesAmt > 0 ? (
                        <span className="text-[10px] text-[#E8C148] font-mono font-bold bg-[#E8C148]/20 border border-[#E8C148]/40 px-2 py-0.5 rounded">
                          Total: ₹{hourChargesAmt.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-mono">
                          (Optional • Manual)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Hours (Hrs)</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min="0"
                          value={billData.hourChargesHrs || ''}
                          onChange={(e) => handleInputChange('hourChargesHrs', e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#10194E] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Price / Rate (₹/hr)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={billData.hourChargesRate || ''}
                          onChange={(e) => handleInputChange('hourChargesRate', e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#10194E] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-neutral-400 block mb-1 font-semibold text-[11px]">Total Price (₹)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={billData.hourChargesTotal !== undefined && billData.hourChargesTotal !== "" ? billData.hourChargesTotal : (hourChargesAmt || '')}
                          onChange={(e) => handleInputChange('hourChargesTotal', e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#10194E] border border-[#E8C148]/40 rounded-lg px-2 py-2 text-[#E8C148] font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Tolls, Parking, Permit & Advance */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate text-[11px] sm:text-xs">Toll Charges (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.tollCharges !== undefined && billData.tollCharges !== "" ? billData.tollCharges : (billData.tollParking || "")}
                        onChange={(e) => {
                          handleInputChange('tollCharges', e.target.value);
                          if (billData.tollParking) handleInputChange('tollParking', '');
                        }}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate text-[11px] sm:text-xs">Parking Charges (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.parkingCharges || ""}
                        onChange={(e) => handleInputChange('parkingCharges', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate text-[11px] sm:text-xs">Permit / Border (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.permitAmt}
                        onChange={(e) => handleInputChange('permitAmt', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold truncate text-[11px] sm:text-xs">Advance Paid (₹)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={billData.advancePaid}
                        onChange={(e) => handleInputChange('advancePaid', e.target.value)}
                        className="w-full bg-[#0B1138] border border-emerald-500/40 rounded-lg px-2 py-2 text-emerald-400 font-mono font-bold text-xs focus:border-[#E8C148] outline-none"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Payment Mode</label>
                      <div className="grid grid-cols-3 gap-1">
                        {['UPI', 'Cash', 'Bank'].map(mode => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleInputChange('paymentMode', mode)}
                            className={`py-2 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${billData.paymentMode === mode
                              ? 'bg-[#E8C148] text-neutral-900 border-[#E8C148]'
                              : 'bg-[#0B1138] text-neutral-400 border-white/10 hover:border-white/30'
                              }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1 font-semibold">Company UPI ID</label>
                      <input
                        type="text"
                        value={billData.upiId}
                        onChange={(e) => handleInputChange('upiId', e.target.value)}
                        className="w-full bg-[#0B1138] border border-white/15 rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:border-[#E8C148] outline-none"
                        placeholder="9894116405@pthdfc"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Proceed to Preview Button */}
                <div className="lg:hidden pt-2 pb-16">
                  <button
                    type="button"
                    onClick={() => setMobileTab('preview')}
                    className="w-full bg-[#E8C148] hover:bg-[#C59C24] text-neutral-900 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg text-sm cursor-pointer"
                  >
                    <span>View Bill Preview & Download</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

              {/* RIGHT COLUMN: Realistic Live Tours & Travels Invoice Preview */}
              <div className={`${mobileTab === 'preview' ? 'block' : 'hidden'} lg:block lg:col-span-7 flex flex-col items-center pb-20 lg:pb-0`}>

                {/* Mobile Zoom / Switch Controls Bar (Only on mobile) */}
                <div className="w-full flex items-center justify-between gap-2 mb-3 bg-[#10194E] p-2.5 rounded-xl border border-white/10 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileTab('form')}
                    className="text-xs text-neutral-300 hover:text-white flex items-center gap-1 font-semibold py-1 px-2 rounded-lg bg-white/5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Edit Form</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-neutral-400 font-medium">Zoom:</span>
                    <button
                      type="button"
                      onClick={() => setMobileFit(true)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all ${mobileFit ? 'bg-[#E8C148] text-neutral-900 border-[#E8C148]' : 'bg-[#0B1138] text-neutral-400 border-white/10'
                        }`}
                    >
                      Fit Phone
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileFit(false)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all ${!mobileFit ? 'bg-[#E8C148] text-neutral-900 border-[#E8C148]' : 'bg-[#0B1138] text-neutral-400 border-white/10'
                        }`}
                    >
                      100% Zoom
                    </button>
                  </div>
                </div>

                {/* Invoice Container with Responsive View Scaling */}
                <div className="w-full overflow-x-auto flex justify-center py-1">
                  <div
                    className={`transition-transform duration-200 origin-top ${mobileFit ? 'scale-[0.52] sm:scale-75 md:scale-90 lg:scale-100' : 'scale-100'
                      }`}
                    style={{
                      // Reduce dead space when scaled on phone screens
                      marginBottom: mobileFit ? '-370px' : '0'
                    }}
                  >
                    <div
                      id="printable-bill"
                      ref={billRef}
                      className="w-[640px] shrink-0 bg-white text-neutral-900 rounded-xl shadow-2xl overflow-hidden font-sans border-2 border-[#10194E]"
                      style={{ minHeight: '840px' }}
                    >
                      {/* Outer Frame Inset */}
                      <div className="p-3 bg-white">
                        <div className="border border-[#10194E] p-4 sm:p-5 space-y-3.5">

                          {/* 1. TOP HEADER BANNER */}
                          <div className="bg-[#10194E] text-white p-3 rounded-lg flex items-start justify-between gap-2.5">
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <div className="w-14 h-14 bg-[#10194E] rounded-xl p-0.5 shadow-md shrink-0 flex items-center justify-center overflow-hidden mt-0.5">
                                <img
                                  src={NITHAM_LOGO_BASE64 || "/logo.png"}
                                  alt="Nithamudayar Emblem"
                                  className="w-full h-full object-contain rounded-lg"
                                />
                              </div>
                              <div className="flex-1 min-w-0 space-y-1">
                                <h1 className="text-[13px] sm:text-[14px] font-black tracking-wide font-heading text-white drop-shadow whitespace-nowrap leading-tight">
                                  {billData.cabServiceName.toUpperCase()}
                                </h1>
                                <p className="text-[9.5px] text-[#E8C148] font-bold tracking-tight leading-tight">
                                  Premium Luxury Fleets • Sedan • SUV • Innova Crysta • Force Tempo Traveller • Urbania •
                                </p>
                                <p className="text-[9px] text-[#E8C148] font-semibold leading-tight">
                                  Kelavasthachavadi Rajamal Grand Pudhu Road, Pattukottai Bypass Road Thanjavur - 614904.
                                </p>
                                <p className="text-[9.5px] text-[#E8C148] font-extrabold leading-tight">
                                  Call: +91 96261 16405 / +91 98941 16405
                                </p>
                              </div>
                            </div>

                            {/* Top-Right Badge */}
                            <div className="bg-[#E8C148] text-[#10194E] px-2.5 py-1.5 rounded-md shrink-0 text-right self-start mt-0.5">
                              <span className="block text-[10.5px] font-black uppercase tracking-wider">
                                TRIP DUTY SLIP & INVOICE
                              </span>
                              <span className="block text-[10px] font-mono font-bold mt-0.5">
                                {billData.billNo}
                              </span>
                              <span className="block text-[9px] font-medium">
                                {billData.date}
                              </span>
                            </div>
                          </div>

                          {/* 2. CUSTOMER & VEHICLE ASSIGNMENT (Dual Cards) */}
                          <div className="grid grid-cols-2 gap-3 text-xs">

                            {/* Customer Box */}
                            <div className="border border-[#edeae1] rounded-lg overflow-hidden bg-[#faf8f5]">
                              <div className="bg-[#10194E] text-white px-2.5 py-1 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                                <User className="w-3 h-3 text-[#E8C148]" />
                                <span>CUSTOMER / PASSENGER</span>
                              </div>
                              <div className="p-2 space-y-1">
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Name:</span>
                                  <span className="font-bold text-neutral-900 truncate">{billData.customerName || 'Walk-in Guest'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Contact:</span>
                                  <span className="font-semibold text-neutral-800 font-mono">{billData.phone || '+91 96261 16405'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Pickup:</span>
                                  <span className="font-semibold text-neutral-800 truncate">{billData.fromLocation || 'Pickup Point'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Route/Drop:</span>
                                  <span className="font-bold text-neutral-900 truncate">{billData.toLocation || 'Destination'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Vehicle Box */}
                            <div className="border border-[#edeae1] rounded-lg overflow-hidden bg-[#faf8f5]">
                              <div className="bg-[#10194E] text-white px-2.5 py-1 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                                <Car className="w-3 h-3 text-[#E8C148]" />
                                <span>VEHICLE & CHAUFFEUR</span>
                              </div>
                              <div className="p-2 space-y-1">
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Vehicle:</span>
                                  <span className="font-bold text-neutral-900 truncate">{billData.vehicleModel || 'Commercial Cab'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Reg. No:</span>
                                  <span className="font-mono font-bold text-neutral-900">{billData.vehicleNo ? billData.vehicleNo.toUpperCase() : '-'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Chauffeur:</span>
                                  <span className="font-semibold text-neutral-800 truncate">{billData.driverName || '-'}</span>
                                </div>
                                <div className="flex">
                                  <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Trip Nature:</span>
                                  <span className="font-semibold text-[#10194E] truncate">{billData.tripType}</span>
                                </div>
                                {dailyRentTotal > 0 && (
                                  <div className="flex">
                                    <span className="text-neutral-500 w-20 shrink-0 text-[10px]">Daily Rent:</span>
                                    <span className="font-bold text-[#10194E] font-bold font-mono text-[10px]">
                                      {billData.dailyRentDays} Day(s) @ ₹{Number(billData.dailyRentRate || 0).toLocaleString('en-IN')}/day
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>

                          {/* 3. TRIP METER ODOMETER DUTY LOG */}
                          <div className="bg-[#f5f1e9] border border-[#e2dcce] rounded-lg p-2.5 grid grid-cols-5 text-center text-xs">
                            <div className="border-r border-[#ded8cb]">
                              <span className="block text-[9px] text-neutral-500 font-bold uppercase">Opening KM</span>
                              <span className="font-mono font-bold text-neutral-900 text-xs">{(Number(billData.openingKm) || 0).toLocaleString()}</span>
                            </div>
                            <div className="border-r border-[#ded8cb]">
                              <span className="block text-[9px] text-neutral-500 font-bold uppercase">Closing KM</span>
                              <span className="font-mono font-bold text-neutral-900 text-xs">{(Number(billData.closingKm) || 0).toLocaleString()}</span>
                            </div>
                            <div className="border-r border-[#ded8cb]">
                              <span className="block text-[9px] text-neutral-500 font-bold uppercase">Total Run</span>
                              <span className="font-mono font-bold text-[#10194E] text-xs">{billData.distanceKm} KM</span>
                            </div>
                            <div className="border-r border-[#ded8cb]">
                              <span className="block text-[9px] text-neutral-500 font-bold uppercase">Billed KM</span>
                              <span className="font-mono font-bold text-neutral-900 text-xs">{billData.distanceKm} KM</span>
                            </div>
                            <div>
                              <span className="block text-[9px] text-neutral-500 font-bold uppercase">Rate / KM</span>
                              <span className="font-mono font-bold text-[#E8C148] text-xs">
                                {Number(billData.ratePerKm) > 0 ? `₹ ${billData.ratePerKm}` : (dailyRentTotal > 0 ? 'Nil / Incl' : '₹ 0')}
                              </span>
                            </div>
                          </div>

                          {/* 4. ITEMIZED CHARGES TABLE */}
                          <div>
                            <table className="w-full border-collapse border border-[#edeae1] text-xs">
                              <thead>
                                <tr className="bg-[#10194E] text-white text-[10px] uppercase font-bold tracking-wider">
                                  <th className="p-2 text-center w-10 border-r border-white/20">S.No</th>
                                  <th className="p-2 text-left border-r border-white/20">Particulars / Description</th>
                                  <th className="p-2 text-center border-r border-white/20">Details / Qty</th>
                                  <th className="p-2 text-right border-r border-white/20">Rate (₹)</th>
                                  <th className="p-2 text-right">Amount (₹)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#edeae1]">
                                {(() => {
                                  const rows = [];
                                  let sNo = 1;
                                  if (dailyRentTotal > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Daily Base Rent / Vehicle Hire Charges',
                                      details: `${billData.dailyRentDays || 1} Day(s)`,
                                      rate: `₹ ${Number(billData.dailyRentRate || 0).toFixed(2)}`,
                                      amount: dailyRentTotal
                                    });
                                  }
                                  if (distanceFare > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Base Kilometre Running Charges',
                                      details: `${billData.distanceKm || 0} KM`,
                                      rate: `₹ ${Number(billData.ratePerKm || 0).toFixed(2)}`,
                                      amount: distanceFare
                                    });
                                  } else if (dailyRentTotal === 0 && Number(billData.distanceKm) > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Base Kilometre Running Charges',
                                      details: `${billData.distanceKm || 0} KM`,
                                      rate: `₹ ${Number(billData.ratePerKm || 0).toFixed(2)}`,
                                      amount: distanceFare
                                    });
                                  }
                                  if (totalBata > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Driver Daily Bata / Allowance (Day Duty)',
                                      details: `${billData.driverBataDays || 1} Day(s)`,
                                      rate: `₹ ${Number(billData.driverBata || 0).toFixed(2)}`,
                                      amount: totalBata
                                    });
                                  }
                                  if (nightBata > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Night Halting Bata (10:00 PM to 06:00 AM)',
                                      details: `${billData.nightBataDays || 1} Night(s)`,
                                      rate: `₹ ${Number(billData.nightBataRate || 0).toFixed(2)}`,
                                      amount: nightBata
                                    });
                                  }
                                  if (tollAmt > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Toll Plaza Charges (Fastag / Actuals)',
                                      details: 'Actuals',
                                      rate: '-',
                                      amount: tollAmt
                                    });
                                  }
                                  if (parkingAmt > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Parking Charges (At Actuals)',
                                      details: 'Actuals',
                                      rate: '-',
                                      amount: parkingAmt
                                    });
                                  }
                                  if (hillCharges > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Hill Station / Ghat Road Charges',
                                      details: billData.hillChargesDetails || 'Hill Charges',
                                      rate: `₹ ${Number(hillCharges).toFixed(2)}`,
                                      amount: hillCharges
                                    });
                                  }
                                  if (hourChargesAmt > 0) {
                                    const hrsVal = billData.hourChargesHrs || hourChargesHrs;
                                    const rateVal = billData.hourChargesRate || hourChargesRate;
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Hourly / Extra Time Charges',
                                      details: hrsVal ? `${hrsVal} Hr(s)` : 'Hourly Usage',
                                      rate: rateVal ? `₹ ${Number(rateVal).toFixed(2)} / hr` : '-',
                                      amount: hourChargesAmt
                                    });
                                  }
                                  if (permitAmt > 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Permit / Border State Tax Charges',
                                      details: 'Actuals',
                                      rate: '-',
                                      amount: permitAmt
                                    });
                                  } else if (waitingAmt > 0 && hourChargesAmt === 0) {
                                    rows.push({
                                      sNo: sNo++,
                                      desc: 'Waiting / Extra Hour Charges',
                                      details: billData.waitingDetails || '-',
                                      rate: '-',
                                      amount: waitingAmt
                                    });
                                  }

                                  if (rows.length === 0) {
                                    return (
                                      <tr>
                                        <td colSpan="5" className="p-4 text-center text-neutral-400 italic">
                                          No billable items entered yet.
                                        </td>
                                      </tr>
                                    );
                                  }

                                  return rows.map((r, i) => (
                                    <tr key={r.sNo} className={i % 2 === 1 ? 'bg-[#faf8f5]' : ''}>
                                      <td className="p-2 text-center font-mono text-neutral-500 border-r border-[#edeae1]">{r.sNo}</td>
                                      <td className="p-2 font-semibold text-neutral-800 border-r border-[#edeae1]">{r.desc}</td>
                                      <td className="p-2 text-center font-mono text-neutral-700 border-r border-[#edeae1]">{r.details}</td>
                                      <td className="p-2 text-right font-mono text-neutral-700 border-r border-[#edeae1]">{r.rate}</td>
                                      <td className="p-2 text-right font-bold font-mono text-neutral-900">₹ {r.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                    </tr>
                                  ));
                                })()}
                              </tbody>
                            </table>
                          </div>

                          {/* 5. AMOUNT IN WORDS BANNER */}
                          <div className="bg-[#faf8f5] border border-[#edeae1] rounded-lg px-3 py-2 text-xs flex items-center justify-between">
                            <div>
                              <span className="font-bold text-[#10194E] uppercase text-[10px] mr-2">Amount in Words:</span>
                              <span className="font-semibold text-neutral-800 italic">{numberToWords(totalFare)}</span>
                            </div>
                          </div>

                          {/* 6. PAYMENT SUMMARY & SETTLEMENT */}
                          <div className="grid grid-cols-2 border border-[#edeae1] rounded-lg overflow-hidden text-xs">

                            {/* Left: Mode, UPI ID & QR Code */}
                            <div className="p-3 bg-[#faf8f5] border-r border-[#edeae1] flex items-center justify-between gap-2.5">
                              <div className="space-y-1.5 flex-1 min-w-0">
                                <span className="font-bold text-[#10194E] block uppercase text-[10px]">Payment Settlement:</span>
                                <div className="flex items-center gap-2 font-semibold text-neutral-800 text-[11px]">
                                  <span className={billData.paymentMode === 'UPI' ? 'font-bold text-[#10194E]' : 'text-neutral-400'}>
                                    [{billData.paymentMode === 'UPI' ? '✓' : ' '}] UPI / GPay
                                  </span>
                                  <span className={billData.paymentMode === 'Cash' ? 'font-bold text-[#10194E]' : 'text-neutral-400'}>
                                    [{billData.paymentMode === 'Cash' ? '✓' : ' '}] Cash
                                  </span>
                                  <span className={billData.paymentMode === 'Bank' ? 'font-bold text-[#10194E]' : 'text-neutral-400'}>
                                    [{billData.paymentMode === 'Bank' ? '✓' : ' '}] Bank
                                  </span>
                                </div>
                                <div className="pt-0.5 text-[10px]">
                                  <span className="text-neutral-500 block">Official UPI ID for Payment:</span>
                                  <span className="font-mono font-bold text-[#10194E] bg-white px-2 py-0.5 rounded border border-[#edeae1] inline-block mt-0.5 text-[11px] shadow-sm">
                                    {billData.upiId || '9894116405@pthdfc'}
                                  </span>
                                </div>
                                <span className="text-[8.5px] text-neutral-500 block">
                                  Scan QR via GPay / PhonePe / Paytm
                                </span>
                              </div>

                              {/* QR Code */}
                              <div className="shrink-0 flex flex-col items-center bg-white p-1.5 rounded-lg border border-[#edeae1] shadow-sm">
                                <img
                                  src="/payment_qr.png"
                                  alt="Payment QR Code"
                                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                                <span className="text-[7.5px] font-bold text-[#10194E] mt-0.5 tracking-tight uppercase">
                                  Scan to Pay
                                </span>
                              </div>
                            </div>

                            {/* Right: Totals */}
                            <div className="p-3 bg-white space-y-1">
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-neutral-600">Total Trip Fare:</span>
                                <span className="font-mono font-bold text-neutral-800">₹ {totalFare.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                              </div>
                              {advance > 0 && (
                                <>
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="text-neutral-600">Advance Paid:</span>
                                    <span className="font-mono font-bold text-blue-900">₹ {advance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                  </div>
                                  <div className="flex justify-between items-center text-xs pb-1 border-b border-[#edeae1]">
                                    <span className="text-neutral-600 font-semibold">Balance Due:</span>
                                    <span className="font-mono font-bold text-red-600">₹ {balanceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                  </div>
                                </>
                              )}

                              {/* Solid Net Amount Banner */}
                              <div className="bg-[#10194E] text-white p-2 rounded-lg flex justify-between items-center mt-1">
                                <span className="font-extrabold uppercase tracking-wide text-[11px]">Net Amount:</span>
                                <span className="text-sm font-extrabold font-mono text-[#E8C148]">
                                  ₹ {totalFare.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </span>
                              </div>
                            </div>

                          </div>

                          {/* 7. TERMS & SIGNATURES */}
                          <div className="pt-1">
                            <span className="block text-[9px] font-bold uppercase text-[#10194E] mb-1">Standard Travel Terms:</span>
                            <ul className="text-[8px] text-neutral-500 space-y-0.5 list-disc list-inside">
                              <li>Tolls, parking fees, and interstate permits are payable as per actuals.</li>
                              <li>Kilometer and duty hours calculated garage-to-garage as per commercial travel regulations.</li>
                              <li>AC will be switched off on steep ghat roads and during vehicle idling.</li>
                            </ul>
                          </div>

                          <div className="grid grid-cols-2 gap-8 pt-4 pb-1 text-center text-xs">
                            <div>
                              <div className="w-3/4 mx-auto border-b border-neutral-400 mb-1"></div>
                              <span className="text-neutral-700 font-bold uppercase text-[9px] block">Customer Signature</span>
                              <span className="text-[8px] text-neutral-400 italic">(Service Satisfactory)</span>
                            </div>
                            <div>
                              <div className="w-3/4 mx-auto border-b border-neutral-400 mb-1"></div>
                              <span className="text-[#10194E] font-bold uppercase text-[9px] block">For NITHAMUDAYAR TOURS & TRAVELS PVT LTD</span>
                              <span className="text-[8px] text-neutral-400 italic">(Authorized Signatory / Chauffeur)</span>
                            </div>
                          </div>

                          {/* 8. FOOTER BANNER */}
                          <div className="bg-[#10194E] text-white text-[10px] text-center py-2 px-3 rounded-lg leading-tight space-y-0.5">
                            <p className="font-bold text-[#E8C148]">
                              Thank you for traveling with Nithamudayar Tours & Travels Pvt Ltd! Wish you a pleasant journey.
                            </p>
                            <p className="text-[8.5px] text-neutral-300">
                              Computer Generated Travel Duty Slip & Invoice • Customer Copy • 24x7 Customer Care: +91 96261 16405 / +91 98941 16405
                            </p>
                          </div>

                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Mobile Sticky Bottom Action Bar (Fixed at bottom on phones) */}
            <div className="lg:hidden p-3 bg-[#0f1426] border-t border-white/10 flex items-center gap-2 shrink-0 z-20 shadow-2xl">
              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={isGeneratingImage}
                className="flex-1 bg-[#10194E] hover:bg-[#252c54] text-[#E8C148] border border-[#E8C148]/40 py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-colors cursor-pointer"
                title="Save PNG image for WhatsApp"
              >
                {downloadImageSuccess ? <Check className="w-4 h-4 text-emerald-400" /> : <ImageIcon className="w-4 h-4 text-[#E8C148]" />}
                <span>{isGeneratingImage ? 'Saving...' : downloadImageSuccess ? 'Saved!' : 'Image'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="flex-1 bg-[#10194E] hover:bg-[#252c54] text-[#E8C148] border border-[#E8C148]/40 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-colors cursor-pointer"
              >
                {downloadSuccess ? <Check className="w-4 h-4 text-white" /> : <Download className="w-4 h-4" />}
                <span>{isGeneratingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="bg-[#10194E] text-[#E8C148] border border-[#E8C148]/40 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
                title="Print"
              >
                <Printer className="w-4 h-4 text-[#E8C148]" />
              </button>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
