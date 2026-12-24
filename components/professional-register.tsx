'use client'

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Home,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Navigation,
  PenTool,
  Phone,
  ScanLine,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import OtpBoxes from '@/components/professional-otp'
import { proMono, proSans } from '@/lib/pro-fonts'
import {
  clearProPrivateCache,
  setProDraftHint,
} from '@/lib/professional-local-cache'
import {
  ProApiError,
  professionalRegistrationApi,
  resolveStatutoryRequirement,
  warmBackend,
  type DocKind,
  type ProfessionalApplicationReceipt,
  type ProfessionalRegistrationPayload,
  type UploadedDocMeta,
} from '@/lib/professional-registration-api'

const STEPS = [
  { title: 'Personal & Identity', sub: 'Legal name, DOB & contact' },
  { title: 'Verify Email', sub: 'Email OTP (required) & mobile' },
  { title: 'Credentials & Scope', sub: 'Council ID, degree & fees' },
  { title: 'Practice & Addresses', sub: 'Clinic & private KYC address' },
  { title: 'Documents & Review', sub: 'Uploads & compliance terms' },
]

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi (NCT)', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman & Nicobar Islands', 'Chandigarh', 'Dadra & Nagar Haveli and Daman & Diu', 'Lakshadweep',
]

const STATE_MEDICAL_COUNCILS = [
  'Andhra Pradesh Medical Council',
  'Assam Medical Council',
  'Bihar Medical Council',
  'Delhi Medical Council',
  'Gujarat Medical Council',
  'Haryana Medical Council',
  'Karnataka Medical Council',
  'Kerala State Medical Councils (TCMC)',
  'Madhya Pradesh Medical Council',
  'Maharashtra Medical Council',
  'Odisha Council of Medical Registration',
  'Punjab Medical Council',
  'Rajasthan Medical Council',
  'Tamil Nadu Medical Council',
  'Telangana State Medical Council',
  'Uttar Pradesh Medical Council',
  'West Bengal Medical Council',
  'National Medical Commission (NMC Central)',
  'Other State Medical Council',
]

const CATEGORIES = [
  'Clinical Psychologist',
  'Counselling Psychologist',
  'Psychiatrist (MD / DNB / DPM)',
  'Rehabilitation Psychologist',
  'Child & Adolescent Psychologist',
  'Neuropsychologist',
  'Couple & Family Therapist',
  'Health / Behavioural Medicine Psychologist',
  'Organisational / Industrial Psychologist',
  'Educational / School Psychologist',
  'Addiction / De-addiction Counsellor',
  'Art / Music / Dance-Movement Therapist',
  'Mental Health Social Worker',
  'Peer Listener (supervised)',
  'Other — specify below',
]

const QUALIFICATIONS = [
  'M.Phil Clinical Psychology (RCI)',
  'M.Clin.Psy / Psy.D. (RCI)',
  'MBBS + M.D. / DNB / DPM Psychiatry',
  'M.A. / M.Sc. Clinical or Counselling Psychology',
  'M.A. / M.Sc. Applied Psychology',
  'Ph.D. in Psychology',
  'PG Diploma (Counselling / Guidance / Clinical)',
  'MSW (Medical & Psychiatric Social Work)',
  'B.A. / B.Sc. Psychology (Student / Supervised Intern)',
  'Other — specify below',
]

const LANGUAGES = [
  'English', 'Hindi', 'Bengali', 'Marathi', 'Telugu', 'Tamil', 'Gujarati', 'Urdu',
  'Kannada', 'Malayalam', 'Odia', 'Punjabi', 'Assamese', 'Nepali', 'Konkani', 'Kashmiri',
]

const FOCUS_AREAS = [
  'Anxiety & Panic',
  'Depression & Low Mood',
  'Trauma & PTSD',
  'Workplace Burnout',
  'Relationships & Couples',
  'OCD & Intrusive Thoughts',
  'LGBTQIA+ Affirmative Care',
  'Addiction & Recovery',
  'Child & Adolescent Care',
]

const THERAPEUTIC_APPROACHES = [
  'CBT',
  'DBT',
  'ACT',
  'Trauma-Informed',
  'REBT',
  'Psychodynamic',
  'Person-Centered',
  'Mindfulness-Based',
  'SFBT',
  'Family Systems',
]

const GENDERS = ['Female', 'Male', 'Non-binary / Other', 'Prefer not to say']

const SERVICE_MODE_OPTIONS = [
  { key: 'online', label: 'Online (Video)', premium: false },
  { key: 'offline', label: 'Offline (In-Person Clinic)', premium: false },
  { key: 'at_home', label: 'At Home (Premium)', premium: true },
] as const

const PRACTICE_SETTINGS = [
  { key: 'online_home', label: 'Online-only (Home / Remote)' },
  { key: 'private_clinic', label: 'Private Clinic / Chamber' },
  { key: 'hospital_opd', label: 'Hospital / Polyclinic OPD' },
  { key: 'institution_ngo', label: 'University / NGO Center' },
] as const

// Stripe Connect / Zocdoc / Cal.com crisp light input styling
const INPUT =
  'h-11 w-full rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-sm text-[#231B38] outline-none transition-all placeholder:text-[#8D84A6] hover:border-[#8D84A6] focus:border-[#584787] focus:ring-3 focus:ring-[#584787]/12'
const LABEL = 'mb-1.5 block text-[13px] font-medium text-[#2E2448]'

function FieldLabel({
  htmlFor,
  children,
  optional = false,
}: {
  htmlFor?: string
  children: React.ReactNode
  optional?: boolean
}) {
  return (
    <label className={LABEL} htmlFor={htmlFor}>
      {children}{' '}
      {optional ? (
        <span className="font-normal text-[#6B6285]">(Optional)</span>
      ) : (
        <span className="text-[#DC2626]">*</span>
      )}
    </label>
  )
}

function ageFromDob(v: string): number {
  const d = new Date(v)
  if (isNaN(d.getTime())) return -1
  const now = new Date()
  let a = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--
  return a
}

export default function ProfessionalRegisterPage() {
  const router = useRouter()
  // Never block fresh applicants on a blank full-screen spinner during backend cold starts;
  // render Step 1 immediately while checking for a saved draft in the background.
  const [checkingDraft, setCheckingDraft] = useState(true)
  const userEditedStep1Ref = useRef(false)
  const [resumedStage, setResumedStage] = useState<string | null>(null)
  const [reviewerFeedback, setReviewerFeedback] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState(false)
  const [step, setStep] = useState(0)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // Step 1
  const [name, setName] = useState('')
  const [dob, setDob] = useState('')
  const [gender, setGender] = useState('')
  const [stateName, setStateName] = useState('')
  const [city, setCity] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [publicAlias, setPublicAlias] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [geoBusy, setGeoBusy] = useState(false)
  const [geoNote, setGeoNote] = useState('')
  const [geoChip, setGeoChip] = useState('')

  // Step 2
  const [channel, setChannel] = useState<'phone' | 'email'>('email')
  const [codeSent, setCodeSent] = useState(false)
  const [otpNote, setOtpNote] = useState('')
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [resendIn, setResendIn] = useState(0)
  const [phoneVerified, setPhoneVerified] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [uploadingKind, setUploadingKind] = useState<DocKind | null>(null)

  // Step 3
  const [isStudent, setIsStudent] = useState(false)
  const [category, setCategory] = useState('')
  const [otherCategory, setOtherCategory] = useState('')
  const [qualification, setQualification] = useState('')
  const [otherQualification, setOtherQualification] = useState('')
  const [university, setUniversity] = useState('')
  const [qualifyingYear, setQualifyingYear] = useState('')
  const [degreeMode, setDegreeMode] = useState<'regular' | 'distance_or_part_time'>('regular')
  const [experience, setExperience] = useState('')

  const [licenseNo, setLicenseNo] = useState('')
  const [stateMedicalCouncil, setStateMedicalCouncil] = useState('')
  const [licenseYear, setLicenseYear] = useState('')
  const [licenseValidUntil, setLicenseValidUntil] = useState('')
  const [supervisorName, setSupervisorName] = useState('')
  const [supervisorCredential, setSupervisorCredential] = useState('')
  const [licensePrecheckNote, setLicensePrecheckNote] = useState('')

  const [languages, setLanguages] = useState<string[]>([])
  const [showOtherLanguage, setShowOtherLanguage] = useState(false)
  const [otherLanguage, setOtherLanguage] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>([])
  const [showOtherFocusArea, setShowOtherFocusArea] = useState(false)
  const [otherFocusArea, setOtherFocusArea] = useState('')
  const [serviceModes, setServiceModes] = useState<('online' | 'offline' | 'at_home')[]>(['online'])
  const [practitionerTier, setPractitionerTier] = useState<'psychologist' | 'psychologist_gold'>('psychologist')
  const [atHomeSurchargeInr, setAtHomeSurchargeInr] = useState('1000')
  const [sessionFeeInr, setSessionFeeInr] = useState('800')

  const [therapeuticApproaches, setTherapeuticApproaches] = useState<string[]>([])
  const [optInTalkNow, setOptInTalkNow] = useState(true)
  const [associationMembership, setAssociationMembership] = useState('')
  const [hasIndemnity, setHasIndemnity] = useState(false)
  const [indemnityPolicyNo, setIndemnityPolicyNo] = useState('')
  const [bio, setBio] = useState('')

  // Step 4
  const [practiceSetting, setPracticeSetting] = useState<'online_home' | 'private_clinic' | 'hospital_opd' | 'institution_ngo'>('online_home')
  const [sameAddress, setSameAddress] = useState(true)
  const [clinicName, setClinicName] = useState('')
  const [profAddr, setProfAddr] = useState({ line1: '', line2: '', city: '', state: '', pincode: '' })
  const [resAddr, setResAddr] = useState({ line1: '', line2: '', city: '', state: '', pincode: '' })
  const [payoutUpi, setPayoutUpi] = useState('')

  // Step 5
  const [docs, setDocs] = useState<Record<DocKind, UploadedDocMeta | null>>({
    govt_id: null,
    degree: null,
    license: null,
    signature: null,
    clinic_proof: null,
    supporting_doc: null,
  })
  const [docErr, setDocErr] = useState('')
  const [consentGoodStanding, setConsentGoodStanding] = useState(false)
  const [consentIndianLaws, setConsentIndianLaws] = useState(false)

  // Step 6
  const [receipt, setReceipt] = useState<ProfessionalApplicationReceipt | null>(null)
  const [receiptPassword, setReceiptPassword] = useState('')
  const [receiptConfirmPassword, setReceiptConfirmPassword] = useState('')
  const [receiptPwSaving, setReceiptPwSaving] = useState(false)
  const [receiptPwSaved, setReceiptPwSaved] = useState(false)
  const [receiptPwErr, setReceiptPwErr] = useState('')

  const statutory = resolveStatutoryRequirement(category, isStudent)
  const canSelectGoldTier = !isStudent && parseInt(experience || '0', 10) >= 5
  const hasInPersonComponent = serviceModes.includes('offline')

  // Hydrate existing draft or changes_requested application in the background;
  // redirect already-submitted/verified practitioners straight to their workspace.
  useEffect(() => {
    let cancelled = false
    warmBackend()

    async function hydrateFromServer() {
      try {
        const draft = await professionalRegistrationApi.getDraft({ timeoutMs: 8000, skipRefresh: true })
        if (cancelled) return

        if (['submitted', 'in_review', 'onboarding_call', 'verified'].includes(draft.verificationStage)) {
          setProDraftHint(false)
          router.replace('/professional/dashboard')
          return
        }

        setProDraftHint(true, draft.verificationStage)
        setResumedStage(draft.verificationStage)
        if (draft.latestFeedback) setReviewerFeedback(draft.latestFeedback)

        // If the applicant already started typing into Step 1 while a cold backend woke up,
        // avoid clobbering their in-progress Step 1 inputs unless this is a changes_requested edit.
        if (draft.personal && (!userEditedStep1Ref.current || draft.verificationStage === 'changes_requested')) {
          setName(draft.personal.fullName || '')
          setDob(draft.personal.dob || '')
          setGender(draft.personal.gender || '')
          setStateName(draft.personal.state || '')
          setCity(draft.personal.city || '')
          if (draft.personal.email) setEmail(draft.personal.email)
          if (draft.personal.phone) setPhone(draft.personal.phone)
          setPublicAlias(draft.personal.publicAlias || '')
          setLinkedinUrl(draft.personal.linkedinOrProfileUrl || '')
          if (draft.personal.geoLat != null && draft.personal.geoLng != null) {
            setGeoChip(`${draft.personal.geoLat}, ${draft.personal.geoLng}`)
          }
        }

        setEmailVerified(Boolean(draft.verification?.emailVerified))
        setPhoneVerified(Boolean(draft.verification?.phoneVerified))

        if (draft.practice) {
          setIsStudent(Boolean(draft.practice.isStudent))
          setCategory(draft.practice.category || '')
          setOtherCategory(draft.practice.otherCategory || '')
          setQualification(draft.practice.qualification || '')
          setOtherQualification(draft.practice.otherQualification || '')
          setUniversity(draft.practice.university || '')
          setQualifyingYear(draft.practice.qualifyingYear || '')
          setDegreeMode(draft.practice.degreeMode || 'regular')
          setExperience(String(draft.practice.experienceYears ?? 0))
          setLicenseNo(draft.practice.licenseNo || '')
          setStateMedicalCouncil(draft.practice.stateMedicalCouncil || '')
          setLicenseYear(draft.practice.licenseYear || '')
          setLicenseValidUntil(draft.practice.licenseValidUntil || '')
          setSupervisorName(draft.practice.supervisorName || '')
          setSupervisorCredential(draft.practice.supervisorCredential || '')
          const knownLangs = draft.practice.languages.filter((l) => LANGUAGES.includes(l))
          const customLangs = draft.practice.languages.filter((l) => !LANGUAGES.includes(l))
          setLanguages(knownLangs)
          if (customLangs.length > 0) {
            setShowOtherLanguage(true)
            setOtherLanguage(customLangs.join(', '))
          }
          const knownFocus = draft.practice.focusAreas.filter((f) => FOCUS_AREAS.includes(f))
          const customFocus = draft.practice.focusAreas.filter((f) => !FOCUS_AREAS.includes(f))
          setFocusAreas(knownFocus)
          if (customFocus.length > 0) {
            setShowOtherFocusArea(true)
            setOtherFocusArea(customFocus.join(', '))
          }
          setTherapeuticApproaches(draft.practice.therapeuticApproaches || [])
          const restoredTier = draft.practice.practitionerTier === 'psychologist_gold' ? 'psychologist_gold' : 'psychologist'
          setPractitionerTier(restoredTier)
          if (Array.isArray(draft.practice.serviceModes) && draft.practice.serviceModes.length > 0) {
            setServiceModes(draft.practice.serviceModes)
          } else {
            const legacy = draft.practice.modality
            if (legacy === 'in_person' || legacy === 'offline') setServiceModes(['offline'])
            else if (legacy === 'hybrid') setServiceModes(['online', 'offline'])
            else if (legacy === 'at_home' && restoredTier === 'psychologist_gold') setServiceModes(['at_home'])
            else setServiceModes(['online'])
          }
          if (draft.practice.atHomeSurchargeInr != null) {
            setAtHomeSurchargeInr(String(draft.practice.atHomeSurchargeInr))
          }
          setSessionFeeInr(String(draft.practice.sessionFeeInr ?? 0))
          setOptInTalkNow(draft.practice.optInTalkNowFreeQueue ?? true)
          setAssociationMembership(draft.practice.associationMembership || '')
          setHasIndemnity(Boolean(draft.practice.hasIndemnityInsurance))
          setIndemnityPolicyNo(draft.practice.indemnityPolicyNo || '')
          setBio(draft.practice.shortBio || '')
        }

        if (draft.addresses) {
          setPracticeSetting(draft.addresses.practiceSetting || 'online_home')
          setSameAddress(Boolean(draft.addresses.sameAsResidential))
          setClinicName(draft.addresses.clinicName || '')
          if (draft.addresses.residentialAddress) {
            setResAddr({
              line1: draft.addresses.residentialAddress.line1 || '',
              line2: draft.addresses.residentialAddress.line2 || '',
              city: draft.addresses.residentialAddress.city || '',
              state: draft.addresses.residentialAddress.state || '',
              pincode: draft.addresses.residentialAddress.pincode || '',
            })
          }
          if (draft.addresses.practiceAddress) {
            setProfAddr({
              line1: draft.addresses.practiceAddress.line1 || '',
              line2: draft.addresses.practiceAddress.line2 || '',
              city: draft.addresses.practiceAddress.city || '',
              state: draft.addresses.practiceAddress.state || '',
              pincode: draft.addresses.practiceAddress.pincode || '',
            })
          }
          setPayoutUpi(draft.addresses.payoutUpiOrBankNote || '')
        }

        if (Array.isArray(draft.documents) && draft.documents.length > 0) {
          const restored: Record<DocKind, UploadedDocMeta | null> = {
            govt_id: null,
            degree: null,
            license: null,
            signature: null,
            clinic_proof: null,
            supporting_doc: null,
          }
          for (const d of draft.documents) {
            if (d.processingStatus !== 'rejected_invalid_file' && d.kind in restored) {
              restored[d.kind] = {
                id: d.id,
                kind: d.kind,
                name: d.originalFilename,
                size: d.sizeBytes,
                mimeType: d.mimeType,
                remoteKey: d.storageAddress || undefined,
                sha256Preview: d.sha256Checksum ? d.sha256Checksum.slice(0, 12) : undefined,
                processingStatus: d.processingStatus,
                processingError: d.processingError ?? null,
              }
            }
          }
          setDocs(restored)
        }

        if (draft.verificationStage === 'draft' && draft.personal?.email && !userEditedStep1Ref.current) {
          setStep(draft.verification?.emailVerified ? 2 : 1)
        } else if (draft.verificationStage === 'changes_requested') {
          setStep(4)
        }
      } catch (e) {
        if (e instanceof ProApiError && (e.status === 401 || e.status === 403)) {
          setProDraftHint(false)
        }
        // Fresh visitor with no draft/session cookie — stay on Step 1
      } finally {
        if (!cancelled) setCheckingDraft(false)
      }
    }

    void hydrateFromServer()
    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    if (name || email || phone) {
      userEditedStep1Ref.current = true
    }
  }, [name, email, phone])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  useEffect(() => {
    setResAddr((prev) => ({
      ...prev,
      city: prev.city || city,
      state: prev.state || stateName,
    }))
    setProfAddr((prev) => ({
      ...prev,
      city: prev.city || city,
      state: prev.state || stateName,
    }))
  }, [city, stateName])

  function detectLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNote('Geolocation unavailable — city above is enough.')
      return
    }
    setGeoBusy(true)
    setGeoNote('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false)
        setGeoChip(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`)
        setGeoNote('Coordinates attached.')
      },
      () => {
        setGeoBusy(false)
        setGeoNote('Permission denied — skipped.')
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  async function savePersonal() {
    if (name.trim().length < 3 || !/^[a-zA-Z][a-zA-Z\s.']*$/.test(name.trim())) {
      return setErr('Enter your full legal name as printed on your degree (letters only, 3+ characters).')
    }
    const a = ageFromDob(dob)
    if (!dob || a < 18 || a > 85) {
      return setErr('Enter a valid date of birth — practitioners must be 18 years or older.')
    }
    if (!gender) return setErr('Select your gender.')
    if (!stateName) return setErr('Select your State / UT.')
    if (city.trim().length < 2) return setErr('Enter your city / base location.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr('Enter a valid email address (required for email verification).')
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
      return setErr('Enter a valid 10-digit Indian mobile number starting with 6–9 (or leave blank).')
    }
    if (linkedinUrl.trim() && !/^https:\/\/.+/i.test(linkedinUrl.trim())) {
      return setErr('Profile / LinkedIn URL must start with https:// (or leave blank).')
    }

    setBusy(true)
    setErr('')
    try {
      const saved = await professionalRegistrationApi.checkAndSavePersonalStep({
        fullName: name.trim(),
        dob,
        gender,
        state: stateName,
        city: city.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        publicAlias: publicAlias.trim() || undefined,
        geoCoords: geoChip || undefined,
        linkedinOrProfileUrl: linkedinUrl.trim() || undefined,
      })
      setProDraftHint(true, 'draft')
      setEmailVerified(Boolean(saved.verification?.emailVerified))
      setPhoneVerified(Boolean(saved.verification?.phoneVerified))
      setChannel('email')
      setCodeSent(false)
      setOtpNote('')
      setStep(1)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function sendCode() {
    if (channel === 'phone' && !/^[6-9]\d{9}$/.test(phone.trim())) {
      return setErr('Enter a valid 10-digit mobile number on Step 1 to verify via SMS.')
    }
    setBusy(true)
    setErr('')
    setOtpNote('')
    try {
      const res = await professionalRegistrationApi.sendOtp({
        channel,
        ...(channel === 'email' ? { email: email.trim() } : { phone: phone.trim() }),
      })
      setCodeSent(true)
      setDigits(Array(6).fill(''))
      setResendIn(res.resendAfterSec || 30)
      if (channel === 'email') {
        setOtpNote(
          res.deliveryMode === 'live'
            ? `Real verification email sent to ${res.maskedTarget}. Check your inbox (or spam folder) for the 6-digit OTP or click the verification link.`
            : res.note || `Verification code dispatched to ${res.maskedTarget}.`,
        )
      } else {
        setOtpNote(
          res.deliveryMode === 'live'
            ? `SMS OTP sent to ${res.maskedTarget}.`
            : res.note || `SMS provider is not configured yet — use Email verification (mandatory) to proceed.`,
        )
      }
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function refreshVerificationFromServer() {
    setBusy(true)
    setErr('')
    try {
      const draft = await professionalRegistrationApi.getDraft()
      setEmailVerified(Boolean(draft.verification?.emailVerified))
      setPhoneVerified(Boolean(draft.verification?.phoneVerified))
      if (draft.verification?.emailVerified) {
        setCodeSent(false)
        setOtpNote('Email verified via verification link.')
      } else {
        setErr('Email is not verified yet. Enter the 6-digit code from your email or click the link inside it.')
      }
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyCode() {
    const entered = digits.join('')
    if (entered.length < 6) return setErr('Enter all 6 digits.')
    setBusy(true)
    setErr('')
    try {
      const res = await professionalRegistrationApi.verifyOtp({
        channel,
        code: entered,
      })
      setEmailVerified(Boolean(res.verification?.emailVerified))
      setPhoneVerified(Boolean(res.verification?.phoneVerified))
      setCodeSent(false)
      setOtpNote('')
      setDigits(Array(6).fill(''))
    } catch (e) {
      setDigits(Array(6).fill(''))
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function runLicensePrecheck() {
    if (!licenseNo.trim()) {
      setLicensePrecheckNote('Enter a registration number first.')
      return
    }
    setBusy(true)
    try {
      const res = await professionalRegistrationApi.precheckCouncilLicense({
        statutoryGroup: statutory.group,
        licenseNo: licenseNo.trim(),
        stateMedicalCouncil: stateMedicalCouncil || undefined,
        category,
        isStudent,
      })
      setLicensePrecheckNote(res.statusNote)
    } catch (e) {
      setLicensePrecheckNote((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function toggleChip(list: string[], setList: (next: string[]) => void, value: string, cap?: number) {
    if (list.includes(value)) {
      setList(list.filter((x) => x !== value))
    } else {
      if (cap && list.length >= cap) return
      setList([...list, value])
    }
  }

  function saveDetails() {
    if (!category) return setErr('Select your professional category.')
    if (category === 'Other — specify below' && otherCategory.trim().length < 3) {
      return setErr('Specify your professional category.')
    }
    if (!qualification) return setErr('Select your highest qualification.')
    if (qualification === 'Other — specify below' && otherQualification.trim().length < 3) {
      return setErr('Specify your qualification.')
    }
    if (university.trim().length < 3) return setErr('Enter your awarding university / institute.')
    const qYear = parseInt(qualifyingYear, 10)
    const maxYear = isStudent ? 2035 : new Date().getFullYear()
    if (!qualifyingYear || isNaN(qYear) || qYear < 1965 || qYear > maxYear) {
      return setErr(isStudent ? 'Enter expected completion year (up to 2035).' : `Enter passing year (1965–${maxYear}).`)
    }
    const yrs = parseInt(experience || '0', 10)
    if (experience === '' || isNaN(yrs) || yrs < 0 || yrs > 60) {
      return setErr('Years of clinical experience must be between 0 and 60.')
    }

    if (isStudent) {
      if (supervisorName.trim().length < 3) return setErr('Students / interns must enter their clinical supervisor’s name.')
      if (supervisorCredential.trim().length < 4) return setErr('Enter your supervisor’s RCI / NMC ID or title.')
    } else if (statutory.group === 'NMC') {
      if (licenseNo.trim().length < 4) return setErr('Psychiatrists must enter an active SMC / NMC registration number.')
      if (!stateMedicalCouncil) return setErr('Select your registering State Medical Council.')
      const regYr = parseInt(licenseYear, 10)
      if (!licenseYear || isNaN(regYr) || regYr < 1965 || regYr > new Date().getFullYear()) {
        return setErr('Enter a valid Medical Council registration year.')
      }
    } else if (statutory.group === 'RCI') {
      if (licenseNo.trim().length < 4) return setErr('Clinical & Rehabilitation Psychologists must enter an RCI CRR number.')
      const validYr = parseInt(licenseValidUntil, 10)
      if (!licenseValidUntil || isNaN(validYr) || validYr < new Date().getFullYear() || validYr > 2040) {
        return setErr('Enter a valid RCI renewal / valid-until year.')
      }
    } else if (licenseNo.trim() && licenseNo.trim().length < 4) {
      return setErr('NCAHP / Council ID looks too short — check it or leave blank.')
    }

    const customLangs = showOtherLanguage
      ? otherLanguage.split(',').map((s) => s.trim()).filter(Boolean)
      : []
    const finalLanguages = [...new Set([...languages, ...customLangs])]
    if (showOtherLanguage && customLangs.length === 0) {
      return setErr('Please specify your other consultation language(s).')
    }
    if (finalLanguages.length < 1) return setErr('Select at least 1 consultation language.')

    const customFocus = showOtherFocusArea
      ? otherFocusArea.split(',').map((s) => s.trim()).filter(Boolean)
      : []
    const finalFocusAreas = [...new Set([...focusAreas, ...customFocus])]
    if (showOtherFocusArea && customFocus.length === 0) {
      return setErr('Please specify your other clinical focus area(s).')
    }
    if (finalFocusAreas.length < 1) return setErr('Select at least 1 primary clinical focus area.')
    if (finalFocusAreas.length > 8) return setErr('Select at most 8 primary clinical focus areas.')

    if (serviceModes.length < 1) {
      return setErr('Select at least one service mode (Online, Offline, or At Home).')
    }
    if (practitionerTier === 'psychologist_gold' && (!canSelectGoldTier)) {
      return setErr('Psychologist Gold / Premium tier requires non-student status and at least 5 years experience.')
    }
    if (serviceModes.includes('at_home') && practitionerTier !== 'psychologist_gold') {
      return setErr('At Home (Premium) consultations require the Psychologist Gold / Premium tier.')
    }

    const feeNum = parseInt(sessionFeeInr || '0', 10)
    if (isNaN(feeNum) || feeNum < 0 || feeNum > 20000) {
      return setErr('Session fee must be between ₹0 and ₹20,000.')
    }

    setErr('')
    setStep(3)
  }

  function saveAddresses() {
    const validPin = (v: string) => /^[1-9]\d{5}$/.test(v)
    if (resAddr.line1.trim().length < 6) return setErr('Residential address line 1 is required (min 6 characters).')
    if (resAddr.city.trim().length < 2) return setErr('Enter the city for your residential KYC address.')
    if (!resAddr.state) return setErr('Select the state for your residential KYC address.')
    if (!validPin(resAddr.pincode)) return setErr('Residential PIN code must be 6 digits.')

    const requiresSeparateClinicAddr = (hasInPersonComponent || practiceSetting !== 'online_home') && !sameAddress
    if (hasInPersonComponent && clinicName.trim().length < 3) {
      return setErr('Enter your clinic / hospital name for in-person consultations.')
    }
    if (requiresSeparateClinicAddr) {
      if (profAddr.line1.trim().length < 6) return setErr('Clinic address line 1 is required.')
      if (profAddr.city.trim().length < 2) return setErr('Enter your clinic city.')
      if (!profAddr.state) return setErr('Select your clinic state.')
      if (!validPin(profAddr.pincode)) return setErr('Clinic PIN code must be 6 digits.')
    }

    setErr('')
    setStep(4)
  }

  async function pickDoc(kind: DocKind, file: File | null) {
    if (!file) {
      const existing = docs[kind]
      setDocErr('')
      if (existing?.id) {
        try {
          await professionalRegistrationApi.deleteDocument(existing.id)
        } catch (e) {
          setDocErr((e as Error).message)
          return
        }
      }
      setDocs((prev) => ({ ...prev, [kind]: null }))
      return
    }
    const isImageOnly = kind === 'signature'
    if (isImageOnly && !['image/jpeg', 'image/png'].includes(file.type)) {
      return setDocErr('Digital signature must be JPG or PNG.')
    }
    if (!isImageOnly && !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      return setDocErr('Documents must be PDF, JPG, or PNG.')
    }
    const cap = isImageOnly ? 2 * 1024 * 1024 : 5 * 1024 * 1024
    if (file.size > cap) {
      return setDocErr(isImageOnly ? 'Signature must be under 2 MB.' : 'Document must be under 5 MB.')
    }
    setDocErr('')
    setUploadingKind(kind)
    try {
      const uploaded = await professionalRegistrationApi.uploadDocument(kind, file)
      setDocs((prev) => ({ ...prev, [kind]: uploaded }))
    } catch (e) {
      setDocErr((e as Error).message)
    } finally {
      setUploadingKind(null)
    }
  }

  async function submitApplication() {
    if (!docs.govt_id || docs.govt_id.processingStatus === 'failed') {
      return setDocErr(
        docs.govt_id?.processingStatus === 'failed'
          ? 'Your Government-issued Photo ID failed storage processing. Remove and re-upload it.'
          : 'Upload your Government-issued Photo ID.',
      )
    }
    if (!docs.degree || docs.degree.processingStatus === 'failed') {
      return setDocErr(
        docs.degree?.processingStatus === 'failed'
          ? 'Your degree certificate failed storage processing. Remove and re-upload it.'
          : 'Upload your highest qualifying degree certificate (or marksheet for interns).',
      )
    }
    if (statutory.licenseRequired && (!docs.license || docs.license.processingStatus === 'failed')) {
      return setDocErr(
        docs.license?.processingStatus === 'failed'
          ? `Your ${statutory.group === 'NMC' ? 'SMC / NMC' : 'RCI CRR'} registration certificate failed storage processing. Remove and re-upload it.`
          : `Upload your ${statutory.group === 'NMC' ? 'SMC / NMC' : 'RCI CRR'} registration certificate.`,
      )
    }
    if (!docs.signature || docs.signature.processingStatus === 'failed') {
      return setDocErr(
        docs.signature?.processingStatus === 'failed'
          ? 'Your digital signature failed storage processing. Remove and re-upload it.'
          : 'Upload your digital signature image.',
      )
    }
    if (!consentGoodStanding) return setDocErr('Please confirm the Good Standing declaration.')
    if (!consentIndianLaws) return setDocErr('Please accept compliance with MHCA 2017, Telemedicine Guidelines & DPDP Act 2023.')

    setBusy(true)
    setDocErr('')
    setErr('')

    const payload: ProfessionalRegistrationPayload = {
      personal: {
        fullName: name.trim(),
        dob,
        gender,
        state: stateName,
        city: city.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        publicAlias: publicAlias.trim() || undefined,
        geoCoords: geoChip || undefined,
        linkedinOrProfileUrl: linkedinUrl.trim() || undefined,
      },
      verification: { phoneVerified, emailVerified },
      practice: {
        isStudent,
        category,
        otherCategory: category === 'Other — specify below' ? otherCategory.trim() : undefined,
        qualification,
        otherQualification: qualification === 'Other — specify below' ? otherQualification.trim() : undefined,
        university: university.trim(),
        qualifyingYear,
        degreeMode,
        experienceYears: parseInt(experience || '0', 10),
        statutoryGroup: statutory.group,
        licenseNo: licenseNo.trim() || undefined,
        stateMedicalCouncil: statutory.group === 'NMC' ? stateMedicalCouncil : undefined,
        licenseYear: statutory.group === 'NMC' ? licenseYear : undefined,
        licenseValidUntil: statutory.group === 'RCI' ? licenseValidUntil : undefined,
        supervisorName: isStudent ? supervisorName.trim() : undefined,
        supervisorCredential: isStudent ? supervisorCredential.trim() : undefined,
        languages: [
          ...new Set([
            ...languages,
            ...(showOtherLanguage ? otherLanguage.split(',').map((s) => s.trim()).filter(Boolean) : []),
          ]),
        ],
        focusAreas: [
          ...new Set([
            ...focusAreas,
            ...(showOtherFocusArea ? otherFocusArea.split(',').map((s) => s.trim()).filter(Boolean) : []),
          ]),
        ],
        modality: serviceModes[0] || 'online',
        practitionerTier,
        serviceModes,
        atHomeSurchargeInr: Math.max(0, Math.min(15000, parseInt(atHomeSurchargeInr || '1000', 10) || 1000)),
        sessionFeeInr: Math.max(0, Math.min(20000, parseInt(sessionFeeInr || '0', 10) || 0)),
        therapeuticApproaches,
        optInTalkNowFreeQueue: optInTalkNow,
        associationMembership: associationMembership.trim() || undefined,
        hasIndemnityInsurance: hasIndemnity,
        indemnityPolicyNo: hasIndemnity ? indemnityPolicyNo.trim() || undefined : undefined,
        shortBio: bio.trim() || undefined,
      },
      addresses: {
        practiceSetting,
        sameAsResidential: sameAddress,
        residentialAddress: resAddr,
        clinicName: clinicName.trim() || undefined,
        practiceAddress: sameAddress ? resAddr : profAddr,
        payoutUpiOrBankNote: payoutUpi.trim() || undefined,
      },
      compliance: {
        documents: docs,
        acceptedGoodStandingNoSanctions: consentGoodStanding,
        acceptedIndianTelehealthAndDpdp: consentIndianLaws,
      },
    }

    try {
      const res = await professionalRegistrationApi.submitApplication(payload)
      clearProPrivateCache()
      setReceipt(res)
      setStep(5)
    } catch (e) {
      setDocErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function continueStep() {
    setDocErr('')
    if (step === 0) void savePersonal()
    else if (step === 1) {
      if (!emailVerified) return setErr('Verify your email address via the 6-digit OTP sent to your inbox before continuing.')
      setErr('')
      setStep(2)
    } else if (step === 2) saveDetails()
    else if (step === 3) saveAddresses()
    else void submitApplication()
  }

  async function saveReceiptPassword() {
    if (receiptPassword.length < 8) {
      setReceiptPwErr('Password must be at least 8 characters long.')
      return
    }
    if (receiptPassword !== receiptConfirmPassword) {
      setReceiptPwErr('Passwords do not match.')
      return
    }
    setReceiptPwSaving(true)
    setReceiptPwErr('')
    try {
      await professionalRegistrationApi.setMyPassword({
        newPassword: receiptPassword,
        confirmPassword: receiptConfirmPassword,
      })
      setReceiptPwSaved(true)
      setReceiptPassword('')
      setReceiptConfirmPassword('')
    } catch (e) {
      setReceiptPwErr((e as Error).message)
    } finally {
      setReceiptPwSaving(false)
    }
  }

  function back() {
    setErr('')
    setDocErr('')
    setStep((s) => Math.max(0, s - 1))
  }

  const contact = channel === 'phone' ? `+91 ${phone}` : email
  const dobMax = new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().slice(0, 10)

  const footerAction =
    step === 0
      ? 'Save & continue'
      : step === 1
        ? 'Continue to credentials'
        : step === 2
          ? 'Continue to addresses'
          : step === 3
            ? 'Continue to documents'
            : 'Submit for verification'

  // ==========================================================================
  // STEP 6: SUBMITTED RECEIPT (Stripe / Zocdoc clean light verification summary)
  // ==========================================================================
  if (step === 5 && receipt) {
    const tempId = receipt.temporaryLoginId || receipt.provisionalWorkspaceId
    return (
      <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38]`}>
        <header className="border-b border-[#E8DFEE] bg-white">
          <div className="mx-auto flex h-15 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link href="/professional" className="flex items-center gap-2.5 text-[#231B38] no-underline">
              <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
              <span className="text-sm font-semibold tracking-tight">psycBridge · Practitioner Portal</span>
            </Link>
            <Link href="/professional/dashboard" className="text-xs font-semibold text-[#584787] hover:underline no-underline">
              Open Workspace →
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4 py-10">
          <div className="rounded-xl border border-[#E8DFEE] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
            <div className="flex items-start gap-4 border-b border-[#E8DFEE] pb-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#ECFDF5] text-[#059669]">
                <CheckCircle2 className="size-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#059669]">
                  Application received · Provisional access active
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#231B38]">
                  Thank you, {name.split(' ')[0]}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52496B]">
                  Your credentials and KYC documents are saved and queued for admin verification ({receipt.statutoryLookupQueue}). We will notify{' '}
                  <span className="font-medium text-[#231B38]">{email}</span>
                  {phone ? (
                    <>
                      {' '}and <span className="font-medium text-[#231B38]">+91 {phone}</span>
                    </>
                  ) : null}{' '}
                  within {receipt.estimatedSlaHours}.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className={`${proMono.className} rounded-md border border-[#E8DFEE] bg-[#FAF6FB] px-2.5 py-1 text-[#231B38]`}>
                    App ID: <strong>{receipt.applicationId}</strong>
                  </span>
                  <span className={`${proMono.className} rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[#047857]`}>
                    Temporary Login ID: <strong>{tempId}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                        void navigator.clipboard.writeText(tempId)
                        setCopiedId(true)
                        setTimeout(() => setCopiedId(false), 2000)
                      }
                    }}
                    className="rounded-md border border-[#D8CBE6] bg-white px-2.5 py-1 text-xs font-medium text-[#231B38] hover:bg-[#FAF6FB]"
                  >
                    {copiedId ? 'Copied ✓' : 'Copy ID'}
                  </button>
                </div>
                {receipt.loginHint && (
                  <p className="mt-2.5 text-xs text-[#52496B]">{receipt.loginHint}</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B6285]">
                Verification checklist
              </h2>
              <div className="mt-3 divide-y divide-[#E8DFEE] rounded-lg border border-[#E8DFEE] bg-[#FAF6FB]">
                {[
                  {
                    title:
                      statutory.group === 'NMC'
                        ? `NMC / ${stateMedicalCouncil || 'State Medical Council'} IMR verification`
                        : statutory.group === 'RCI'
                          ? `RCI Central Rehabilitation Register (CRR #${licenseNo}) check`
                          : isStudent
                            ? `University & Supervisor (${supervisorName}) check`
                            : 'University degree & NCAHP / Allied registry check',
                    sub: 'Matching Govt Photo ID, degree scan, signature & standing',
                    tag: 'In Queue',
                  },
                  {
                    title: '15-min Clinical Onboarding & Safety Call',
                    sub: 'MHCA 2017 crisis protocol & Talk Now guidelines',
                    tag: 'Pending',
                  },
                  {
                    title: 'Live Directory Listing & Client Routing',
                    sub: 'Verified badge + exact qualification displayed to seekers',
                    tag: 'Pending',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#231B38]">{item.title}</p>
                      <p className="text-xs text-[#6B6285]">{item.sub}</p>
                    </div>
                    <span className="shrink-0 rounded-md border border-[#E8DFEE] bg-white px-2.5 py-1 text-xs font-medium text-[#52496B]">
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
                <p className="text-xs font-semibold text-[#065F46]">Unlocked now (Setup Mode)</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#047857]">
                  <li>✓ Practitioner dashboard &amp; profile bio</li>
                  <li>✓ Working hours &amp; fee configuration</li>
                  <li>✓ Audio / video pre-flight check</li>
                  <li>✓ Sandbox SOAP note templates</li>
                </ul>
              </div>
              <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4">
                <p className="text-xs font-semibold text-[#3B2D5C]">Locked until audit clears</p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#6B6285]">
                  <li>• Accepting live paying / Talk Now clients</li>
                  <li>• Public verified directory profile</li>
                  <li>• Circle referral handoffs (up to 3 hops)</li>
                  <li>• Bank / UPI payouts &amp; settlements</li>
                </ul>
              </div>
            </div>

            {/* Optional Post-Registration Password Setup */}
            <div className="mt-6 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 size-4 shrink-0 text-[#584787]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#231B38]">
                    Set a Sign-In Password (Optional)
                  </p>
                  <p className="mt-0.5 text-xs text-[#52496B]">
                    Password sign-in is the default on the practitioner login page (OTP is always available too). Set one now, or anytime later under <strong>Settings</strong> or via <strong>Forgot password?</strong>.
                  </p>

                  {receiptPwSaved ? (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#047857]">
                      <CheckCircle2 className="size-3.5" /> Password saved! You can now sign in with Password or OTP.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={receiptPassword}
                          onChange={(e) => {
                            setReceiptPassword(e.target.value)
                            if (receiptPwErr) setReceiptPwErr('')
                          }}
                          placeholder="Create password (min 8 chars)"
                          className="h-9.5 w-full rounded-lg border border-[#D8CBE6] bg-white px-3 text-xs text-[#231B38] outline-none placeholder:text-[#8D84A6] focus:border-[#584787]"
                        />
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={receiptConfirmPassword}
                          onChange={(e) => {
                            setReceiptConfirmPassword(e.target.value)
                            if (receiptPwErr) setReceiptPwErr('')
                          }}
                          placeholder="Confirm password"
                          className="h-9.5 w-full rounded-lg border border-[#D8CBE6] bg-white px-3 text-xs text-[#231B38] outline-none placeholder:text-[#8D84A6] focus:border-[#584787]"
                        />
                      </div>
                      {receiptPwErr && (
                        <p className="text-xs text-[#B91C1C]">{receiptPwErr}</p>
                      )}
                      <button
                        type="button"
                        disabled={receiptPwSaving || receiptPassword.length < 8 || receiptConfirmPassword.length < 8}
                        onClick={() => void saveReceiptPassword()}
                        className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#584787] bg-white px-3.5 text-xs font-semibold text-[#584787] hover:bg-[#FCEBF0] disabled:opacity-50"
                      >
                        {receiptPwSaving ? 'Saving…' : 'Save Password'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8DFEE] pt-5">
              <p className="text-xs text-[#6B6285]">
                You are already signed in. Save your Temporary Login ID for future sign-ins.
              </p>
              <Link href="/professional/dashboard" className="no-underline">
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772]"
                >
                  Open Your Workspace <ArrowRight className="size-4" />
                </button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className={`${proSans.className} min-h-screen bg-[#F9F5FA] text-[#231B38]`}>
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#E8DFEE] bg-white">
        <div className="mx-auto flex min-h-14 sm:min-h-15 max-w-3xl items-center justify-between gap-2.5 px-3.5 sm:px-6 py-1.5">
          <Link href="/professional" className="flex min-h-11 items-center gap-2 sm:gap-2.5 text-[#231B38] no-underline min-w-0">
            <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
            <span className="min-w-0">
              <strong className="block text-sm font-semibold leading-tight">psycBridge</strong>
              <span className="flex items-center gap-1.5 truncate text-[11px] text-[#6B6285]">
                <span>Practitioner Registration</span>
                {checkingDraft && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6FB] px-1.5 py-0.5 text-[10px] text-[#584787]">
                    <Loader2 className="size-2.5 animate-spin" /> Syncing draft
                  </span>
                )}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
            <Link
              href="/professional/field-guide"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex min-h-10 items-center text-[11px] text-[#6B6285] hover:text-[#231B38] hover:underline no-underline"
            >
              Required vs Optional ↗
            </Link>
            <Link
              href="/professional/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex min-h-10 items-center text-[11px] text-[#6B6285] hover:text-[#231B38] hover:underline no-underline"
            >
              Terms ↗
            </Link>
            <Link
              href="/professional/login"
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-[#D8CBE6] bg-[#FAF6FB] px-3 font-semibold text-[#584787] hover:bg-[#F3ECF8] no-underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-3.5 py-5 sm:px-6 sm:py-8">
        {/* Horizontal Steps on Top — compact circles below lg so 768px tablet never overflows */}
        <nav aria-label="Registration steps" className="mb-5 sm:mb-6 rounded-xl border border-[#E8DFEE] bg-white px-3.5 py-3.5 sm:px-5 shadow-[0_1px_2px_rgba(10,37,64,0.04)]">
          <ol className="flex items-center justify-between gap-1.5 sm:gap-2">
            {STEPS.map((s, i) => {
              const done = i < step
              const active = i === step
              return (
                <li key={s.title} className="flex flex-1 min-w-0 items-center gap-1.5 sm:gap-2 last:flex-none">
                  <button
                    type="button"
                    disabled={i > step}
                    aria-label={`Step ${i + 1}: ${s.title}`}
                    onClick={() => {
                      if (i < step) {
                        setErr('')
                        setDocErr('')
                        setStep(i)
                      }
                    }}
                    className={`flex min-h-10 min-w-10 items-center justify-center lg:justify-start gap-2 rounded-lg text-left transition-opacity ${
                      i > step ? 'opacity-50 cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <span
                      className={`grid size-8 sm:size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors ${
                        done
                          ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                          : active
                            ? 'bg-[#584787] text-white'
                            : 'bg-[#E8DFEE] text-[#52496B]'
                      }`}
                    >
                      {done ? <Check className="size-3.5" /> : i + 1}
                    </span>
                    <span className="hidden lg:block truncate">
                      <span className={`block text-xs font-semibold ${active ? 'text-[#231B38]' : done ? 'text-[#059669]' : 'text-[#6B6285]'}`}>
                        {s.title}
                      </span>
                    </span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <span className={`h-px flex-1 ${done ? 'bg-[#6EE7B7]' : 'bg-[#E8DFEE]'}`} />
                  )}
                </li>
              )
            })}
          </ol>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-[#6B6285] lg:hidden">
            <span className="font-medium text-[#231B38]">
              Step {step + 1} of {STEPS.length}: {STEPS[step].title}
            </span>
            <span>{STEPS[step].sub}</span>
          </div>
        </nav>

        {/* Reviewer feedback banner when editing a changes_requested application */}
        {resumedStage === 'changes_requested' && (
          <div className="mb-5 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3.5 text-xs text-[#9A3412] space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-semibold text-[#C2410C]">Reviewer Requested Changes — Resubmit Updated Application</strong>
              <Link href="/professional/dashboard" className="font-semibold text-[#C2410C] underline">
                Back to Workspace
              </Link>
            </div>
            {reviewerFeedback && <p className="leading-relaxed">Feedback: {reviewerFeedback}</p>}
          </div>
        )}

        {/* Main Centered Form Card */}
        <main className="rounded-xl border border-[#E8DFEE] bg-white shadow-[0_1px_3px_rgba(10,37,64,0.06)]">
            <div className="p-6 sm:p-8">
              {/* ============================================================
                  STEP 1: PERSONAL & IDENTITY
                 ============================================================ */}
              {step === 0 && (
                <>
                  <div className="border-b border-[#E8DFEE] pb-4">
                    <p className={`${proMono.className} text-[11px] font-medium text-[#584787]`}>STEP 1 OF 5</p>
                    <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[#231B38]">
                      Personal &amp; identity details
                    </h1>
                    <p className="mt-1 text-sm text-[#52496B]">
                      Use your legal details as printed on your degree or council certificate. Seekers never see your private KYC data.
                    </p>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <FieldLabel htmlFor="pf-name">Full legal name</FieldLabel>
                      <input
                        id="pf-name"
                        className={INPUT}
                        placeholder="e.g. Dr. Maya Sen"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <p className="mt-1 text-xs text-[#6B6285]">Matched during NMC / RCI / University verification.</p>
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-dob">Date of birth</FieldLabel>
                      <input
                        id="pf-dob"
                        type="date"
                        className={`${INPUT} ${proMono.className}`}
                        max={dobMax}
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                      />
                      {dob && ageFromDob(dob) >= 0 && (
                        <p className="mt-1 text-xs text-[#6B6285]">Age: {ageFromDob(dob)} years</p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-gender">Gender</FieldLabel>
                      <select id="pf-gender" className={INPUT} value={gender} onChange={(e) => setGender(e.target.value)}>
                        <option value="">Select gender</option>
                        {GENDERS.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-state">State / Union Territory</FieldLabel>
                      <select id="pf-state" className={INPUT} value={stateName} onChange={(e) => setStateName(e.target.value)}>
                        <option value="">Select state</option>
                        {STATES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-city">City / Base location</FieldLabel>
                      <input
                        id="pf-city"
                        className={INPUT}
                        placeholder="e.g. Bengaluru, Pune"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-email">Work / primary email</FieldLabel>
                      <input
                        id="pf-email"
                        type="email"
                        className={INPUT}
                        placeholder="name@clinic.org"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          setEmailVerified(false)
                        }}
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="pf-phone" optional>Mobile number</FieldLabel>
                      <div className="flex h-11 items-center gap-2 rounded-lg border border-[#D8CBE6] bg-white px-3 focus-within:border-[#584787] focus-within:ring-3 focus-within:ring-[#584787]/12">
                        <span className={`${proMono.className} text-sm font-medium text-[#6B6285]`}>+91</span>
                        <span className="h-5 w-px bg-[#E8DFEE]" />
                        <input
                          id="pf-phone"
                          inputMode="numeric"
                          maxLength={10}
                          className={`${proMono.className} h-full w-full bg-transparent text-sm text-[#231B38] outline-none placeholder:text-[#8D84A6]`}
                          placeholder="9876543210"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                            setPhoneVerified(false)
                          }}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6285]">
                        Optional Profile Details
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel htmlFor="pf-alias" optional>
                            Public display alias
                          </FieldLabel>
                          <input
                            id="pf-alias"
                            className={INPUT}
                            placeholder="e.g. Dr. Maya or CalmWillow"
                            value={publicAlias}
                            onChange={(e) => setPublicAlias(e.target.value)}
                          />
                        </div>
                        <div>
                          <FieldLabel htmlFor="pf-linkedin" optional>
                            LinkedIn / clinic URL
                          </FieldLabel>
                          <input
                            id="pf-linkedin"
                            className={INPUT}
                            placeholder="https://linkedin.com/in/..."
                            value={linkedinUrl}
                            onChange={(e) => setLinkedinUrl(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={detectLocation}
                          className="inline-flex min-h-10.5 items-center gap-1.5 rounded-lg border border-[#D8CBE6] bg-white px-3.5 py-2 text-xs font-medium text-[#3B2D5C] hover:bg-[#F3ECF8]"
                        >
                          {geoBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Navigation className="size-3.5" />}
                          {geoBusy ? 'Detecting…' : 'Attach GPS location (Optional)'}
                        </button>
                        {geoChip && (
                          <span className={`${proMono.className} inline-flex items-center gap-1 rounded-md border border-[#D8CBE6] bg-white px-2 py-1 text-xs text-[#584787]`}>
                            <MapPin className="size-3" /> {geoChip}
                          </span>
                        )}
                        {geoNote && <span className="text-xs text-[#6B6285]">{geoNote}</span>}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================
                  STEP 2: VERIFY EMAIL (MANDATORY VIA LIVE SMTP) & OPTIONAL MOBILE
                 ============================================================ */}
              {step === 1 && (
                <>
                  <div className="border-b border-[#E8DFEE] pb-4">
                    <p className={`${proMono.className} text-[11px] font-medium text-[#584787]`}>STEP 2 OF 5</p>
                    <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[#231B38]">
                      Verify your email address
                    </h1>
                    <p className="mt-1 text-sm text-[#52496B]">
                      Email verification is mandatory. We send a real 6-digit OTP and verification link to your inbox and validate it via Redis.
                    </p>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Verification channel">
                    <button
                      type="button"
                      disabled={codeSent}
                      onClick={() => {
                        setChannel('email')
                        setCodeSent(false)
                        setOtpNote('')
                        setDigits(Array(6).fill(''))
                        setErr('')
                      }}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-all disabled:cursor-not-allowed ${
                        channel === 'email'
                          ? 'border-2 border-[#584787] bg-[#FCEBF0]'
                          : 'border-[#E8DFEE] bg-white hover:border-[#8D84A6]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Mail className="size-4 shrink-0 text-[#584787]" />
                        <span className="min-w-0">
                          <strong className="block truncate text-sm font-semibold text-[#231B38]">{email}</strong>
                          <span className="block text-xs text-[#6B6285]">Required · Email OTP</span>
                        </span>
                      </span>
                      {emailVerified && (
                        <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                          Verified
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={codeSent || !phone.trim()}
                      onClick={() => {
                        setChannel('phone')
                        setCodeSent(false)
                        setOtpNote('')
                        setDigits(Array(6).fill(''))
                        setErr('')
                      }}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        channel === 'phone'
                          ? 'border-2 border-[#584787] bg-[#FCEBF0]'
                          : 'border-[#E8DFEE] bg-white hover:border-[#8D84A6]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Phone className="size-4 shrink-0 text-[#52496B]" />
                        <span className="min-w-0">
                          <strong className="block text-sm font-semibold text-[#231B38]">
                            {phone.trim() ? `Mobile (+91 ${phone})` : 'Mobile not provided'}
                          </strong>
                          <span className="block text-xs text-[#6B6285]">Optional</span>
                        </span>
                      </span>
                      {phoneVerified && (
                        <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                          Verified
                        </span>
                      )}
                    </button>
                  </div>

                  {(channel === 'phone' && phoneVerified) || (channel === 'email' && emailVerified) ? (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm text-[#047857]">
                      <span className="flex items-center gap-2 font-medium">
                        <CheckCircle2 className="size-4" />
                        {channel === 'phone' ? `+91 ${phone}` : email} verified.
                      </span>
                      {channel === 'email' && phone.trim() && !phoneVerified && (
                        <button
                          type="button"
                          onClick={() => setChannel('phone')}
                          className="text-xs font-semibold text-[#231B38] underline"
                        >
                          Also verify mobile (Optional) →
                        </button>
                      )}
                    </div>
                  ) : !codeSent ? (
                    <div className="mt-5 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-5">
                      <p className="text-sm text-[#3B2D5C]">
                        We will send a real 6-digit verification code{channel === 'email' ? ' and one-click link' : ''} to{' '}
                        <strong className="text-[#231B38]">{contact}</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={sendCode}
                        disabled={busy}
                        className="mt-4 inline-flex h-10.5 items-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
                      >
                        {busy ? 'Sending…' : channel === 'email' ? 'Send Email OTP' : 'Send SMS OTP'} <ArrowRight className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-5">
                      <p className="text-sm text-[#3B2D5C]">
                        Enter the 6-digit code sent to <strong className="text-[#231B38]">{contact}</strong>.
                      </p>
                      {otpNote && (
                        <p className="mt-1.5 text-xs text-[#584787]">{otpNote}</p>
                      )}
                      <div className="mt-4">
                        <OtpBoxes digits={digits} setDigits={setDigits} invalid={!!err && digits.join('').length === 6} />
                      </div>
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={verifyCode}
                          disabled={busy || digits.join('').length < 6}
                          className="inline-flex h-10.5 items-center gap-2 rounded-lg bg-[#584787] px-5 text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
                        >
                          {busy ? 'Verifying…' : 'Confirm code'} <Check className="size-4" />
                        </button>
                        {channel === 'email' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={refreshVerificationFromServer}
                            className="inline-flex h-10.5 items-center rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-xs font-medium text-[#231B38] hover:bg-[#F3ECF8]"
                          >
                            I clicked the email link →
                          </button>
                        )}
                        {resendIn > 0 ? (
                          <span className="text-xs text-[#6B6285]">Resend in {resendIn}s</span>
                        ) : (
                          <button type="button" onClick={sendCode} className="text-xs font-semibold text-[#584787] hover:underline">
                            Resend code
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ============================================================
                  STEP 3: CREDENTIALS, STATUTORY COUNCIL & CLINICAL SCOPE
                 ============================================================ */}
              {step === 2 && (
                <>
                  <div className="border-b border-[#E8DFEE] pb-4">
                    <p className={`${proMono.className} text-[11px] font-medium text-[#584787]`}>STEP 3 OF 5</p>
                    <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[#231B38]">
                      Credentials, council &amp; practice scope
                    </h1>
                    <p className="mt-1 text-sm text-[#52496B]">
                      Registration fields adapt based on whether you are under NMC, RCI, NCAHP, or a supervised internship.
                    </p>
                  </div>

                  <div className="mt-6 space-y-5">
                    {/* Practice Tier */}
                    <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4">
                      <label className="flex cursor-pointer items-center justify-between gap-3">
                        <span className="flex items-center gap-3">
                          <GraduationCap className="size-5 shrink-0 text-[#584787]" />
                          <span>
                            <strong className="block text-sm font-semibold text-[#231B38]">
                              Student / Supervised Clinical Intern
                            </strong>
                            <span className="block text-xs text-[#6B6285]">
                              Zero years experience allowed · Independent license exempt · Supervisor details required
                            </span>
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          className="size-4.5 accent-[#584787]"
                          checked={isStudent}
                          onChange={(e) => {
                            setIsStudent(e.target.checked)
                            setLicensePrecheckNote('')
                          }}
                        />
                      </label>

                      {isStudent && (
                        <div className="mt-4 grid gap-4 border-t border-[#E8DFEE] pt-4 sm:grid-cols-2">
                          <div>
                            <FieldLabel htmlFor="pf-sup-name">Clinical supervisor full name</FieldLabel>
                            <input
                              id="pf-sup-name"
                              className={INPUT}
                              placeholder="e.g. Dr. Kavita Rao"
                              value={supervisorName}
                              onChange={(e) => setSupervisorName(e.target.value)}
                            />
                          </div>
                          <div>
                            <FieldLabel htmlFor="pf-sup-id">Supervisor RCI / NMC ID or Title</FieldLabel>
                            <input
                              id="pf-sup-id"
                              className={INPUT}
                              placeholder="e.g. RCI CRR A31024"
                              value={supervisorCredential}
                              onChange={(e) => setSupervisorCredential(e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <FieldLabel htmlFor="pf-category">Professional category</FieldLabel>
                        <select
                          id="pf-category"
                          className={INPUT}
                          value={category}
                          onChange={(e) => {
                            setCategory(e.target.value)
                            setLicensePrecheckNote('')
                          }}
                        >
                          <option value="">Select category</option>
                          {CATEGORIES.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                        {category === 'Other — specify below' && (
                          <input
                            className={`${INPUT} mt-2`}
                            placeholder="Specify your category"
                            value={otherCategory}
                            onChange={(e) => setOtherCategory(e.target.value)}
                          />
                        )}
                      </div>

                      <div>
                        <FieldLabel htmlFor="pf-qual">Highest qualification</FieldLabel>
                        <select
                          id="pf-qual"
                          className={INPUT}
                          value={qualification}
                          onChange={(e) => setQualification(e.target.value)}
                        >
                          <option value="">Select qualification</option>
                          {QUALIFICATIONS.map((q) => (
                            <option key={q}>{q}</option>
                          ))}
                        </select>
                        {qualification === 'Other — specify below' && (
                          <input
                            className={`${INPUT} mt-2`}
                            placeholder="Specify your qualification"
                            value={otherQualification}
                            onChange={(e) => setOtherQualification(e.target.value)}
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <FieldLabel htmlFor="pf-univ">
                          {isStudent ? 'College / University' : 'Awarding University / Institute'}
                        </FieldLabel>
                        <input
                          id="pf-univ"
                          className={INPUT}
                          placeholder="e.g. NIMHANS, TISS Mumbai, DU"
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <FieldLabel htmlFor="pf-qyear">{isStudent ? 'Grad year' : 'Passing year'}</FieldLabel>
                          <input
                            id="pf-qyear"
                            inputMode="numeric"
                            maxLength={4}
                            className={`${INPUT} ${proMono.className}`}
                            placeholder={isStudent ? '2027' : '2021'}
                            value={qualifyingYear}
                            onChange={(e) => setQualifyingYear(e.target.value.replace(/\D/g, ''))}
                          />
                        </div>
                        <div>
                          <FieldLabel htmlFor="pf-exp">Experience (yrs)</FieldLabel>
                          <input
                            id="pf-exp"
                            inputMode="numeric"
                            maxLength={2}
                            className={`${INPUT} ${proMono.className}`}
                            placeholder={isStudent ? '0' : '4'}
                            value={experience}
                            onChange={(e) => setExperience(e.target.value.replace(/\D/g, ''))}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <FieldLabel>Degree study mode</FieldLabel>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {[
                          { key: 'regular' as const, label: 'Regular / Full-time Campus Program' },
                          { key: 'distance_or_part_time' as const, label: 'Distance / Open / Part-time' },
                        ].map((m) => (
                          <button
                            key={m.key}
                            type="button"
                            onClick={() => setDegreeMode(m.key)}
                            className={`rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                              degreeMode === m.key
                                ? 'border-2 border-[#584787] bg-[#FCEBF0] text-[#231B38]'
                                : 'border-[#D8CBE6] bg-white text-[#52496B] hover:border-[#8D84A6]'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Dynamic Statutory License Box */}
                    {category && (
                      <div
                        className={`rounded-lg border p-4 space-y-3 ${
                          statutory.licenseRequired ? 'border-[#584787]/35 bg-[#FCEBF0]/60' : 'border-[#E8DFEE] bg-[#FAF6FB]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold text-[#231B38]">
                            <ShieldCheck className="size-4 text-[#584787]" />
                            {statutory.councilLabel}
                          </span>
                          <span className="text-xs font-medium text-[#52496B]">
                            {statutory.licenseRequired ? `Required (${statutory.group})` : 'Optional'}
                          </span>
                        </div>
                        <p className="text-xs text-[#52496B]">{statutory.registryHint}</p>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className={statutory.group === 'NCAHP_OR_ALLIED' || isStudent ? 'sm:col-span-2' : ''}>
                            <label className={LABEL} htmlFor="pf-reg">
                              {statutory.numberLabel}
                            </label>
                            <div className="flex flex-col min-[380px]:flex-row gap-2">
                              <input
                                id="pf-reg"
                                className={`${INPUT} ${proMono.className}`}
                                placeholder={statutory.numberPlaceholder}
                                value={licenseNo}
                                onChange={(e) => setLicenseNo(e.target.value)}
                              />
                              <button
                                type="button"
                                onClick={runLicensePrecheck}
                                disabled={busy}
                                className="min-h-11 shrink-0 rounded-lg border border-[#D8CBE6] bg-white px-4 text-xs font-semibold text-[#584787] hover:bg-[#FAF6FB]"
                              >
                                Pre-check
                              </button>
                            </div>
                          </div>

                          {statutory.group === 'NMC' && !isStudent && (
                            <>
                              <div>
                                <FieldLabel htmlFor="pf-smc">State Medical Council</FieldLabel>
                                <select
                                  id="pf-smc"
                                  className={INPUT}
                                  value={stateMedicalCouncil}
                                  onChange={(e) => setStateMedicalCouncil(e.target.value)}
                                >
                                  <option value="">Select SMC</option>
                                  {STATE_MEDICAL_COUNCILS.map((smc) => (
                                    <option key={smc}>{smc}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <FieldLabel htmlFor="pf-lic-yr">Council Registration Year</FieldLabel>
                                <input
                                  id="pf-lic-yr"
                                  inputMode="numeric"
                                  maxLength={4}
                                  className={`${INPUT} ${proMono.className}`}
                                  placeholder="2019"
                                  value={licenseYear}
                                  onChange={(e) => setLicenseYear(e.target.value.replace(/\D/g, ''))}
                                />
                              </div>
                            </>
                          )}

                          {statutory.group === 'RCI' && !isStudent && (
                            <div>
                              <FieldLabel htmlFor="pf-rci-exp">RCI Valid-Until Year</FieldLabel>
                              <input
                                id="pf-rci-exp"
                                inputMode="numeric"
                                maxLength={4}
                                className={`${INPUT} ${proMono.className}`}
                                placeholder="2028"
                                value={licenseValidUntil}
                                onChange={(e) => setLicenseValidUntil(e.target.value.replace(/\D/g, ''))}
                              />
                            </div>
                          )}
                        </div>

                        {licensePrecheckNote && (
                          <p className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857]">
                            {licensePrecheckNote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Languages */}
                    <div>
                      <FieldLabel>Consultation languages (select 1 or more)</FieldLabel>
                      <div className="flex flex-wrap gap-1.5">
                        {LANGUAGES.map((l) => {
                          const active = languages.includes(l)
                          return (
                            <button
                              key={l}
                              type="button"
                              onClick={() => toggleChip(languages, setLanguages, l)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#584787] bg-[#584787] text-white'
                                  : 'border-[#D8CBE6] bg-white text-[#3B2D5C] hover:bg-[#FAF6FB]'
                              }`}
                            >
                              {l}
                            </button>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() => setShowOtherLanguage((v) => !v)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            showOtherLanguage
                              ? 'border-[#584787] bg-[#584787] text-white'
                              : 'border-[#D8CBE6] bg-white text-[#3B2D5C] hover:bg-[#FAF6FB]'
                          }`}
                        >
                          Other
                        </button>
                      </div>
                      {showOtherLanguage && (
                        <input
                          type="text"
                          className={`${INPUT} mt-2`}
                          placeholder="Specify other language(s), e.g. French, Spanish"
                          value={otherLanguage}
                          onChange={(e) => setOtherLanguage(e.target.value)}
                        />
                      )}
                    </div>

                    {/* Focus Areas */}
                    <div>
                      <FieldLabel>Primary clinical focus areas (1–8 · selected {focusAreas.length}/8)</FieldLabel>
                      <div className="flex flex-wrap gap-1.5">
                        {FOCUS_AREAS.map((area) => {
                          const active = focusAreas.includes(area)
                          return (
                            <button
                              key={area}
                              type="button"
                              onClick={() => toggleChip(focusAreas, setFocusAreas, area, 8)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#231B38] bg-[#231B38] text-white'
                                  : 'border-[#D8CBE6] bg-white text-[#3B2D5C] hover:bg-[#FAF6FB]'
                              }`}
                            >
                              {area}
                            </button>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() => setShowOtherFocusArea((v) => !v)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            showOtherFocusArea
                              ? 'border-[#231B38] bg-[#231B38] text-white'
                              : 'border-[#D8CBE6] bg-white text-[#3B2D5C] hover:bg-[#FAF6FB]'
                          }`}
                        >
                          Other
                        </button>
                      </div>
                      {showOtherFocusArea && (
                        <input
                          type="text"
                          className={`${INPUT} mt-2`}
                          placeholder="Specify other focus area(s), e.g. Grief, Sleep"
                          value={otherFocusArea}
                          onChange={(e) => setOtherFocusArea(e.target.value)}
                        />
                      )}
                    </div>

                    {/* Psychologist Tier & Service Modes (Online / Offline / At Home Premium) */}
                    <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-4">
                      <div>
                        <FieldLabel>Psychologist Tier</FieldLabel>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPractitionerTier('psychologist')
                              setServiceModes((prev) => {
                                const cleaned = prev.filter((m) => m !== 'at_home')
                                return cleaned.length > 0 ? cleaned : ['online']
                              })
                            }}
                            className={`rounded-lg border p-3 text-left transition-all ${
                              practitionerTier === 'psychologist'
                                ? 'border-2 border-[#584787] bg-[#FCEBF0]'
                                : 'border-[#D8CBE6] bg-white hover:border-[#8D84A6]'
                            }`}
                          >
                            <strong className="block text-xs font-semibold text-[#231B38]">Psychologist</strong>
                            <span className="mt-0.5 block text-[11px] text-[#6B6285]">
                              Standard tier · Eligible for Online &amp; Offline client bookings
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={!canSelectGoldTier}
                            onClick={() => setPractitionerTier('psychologist_gold')}
                            className={`rounded-lg border p-3 text-left transition-all disabled:opacity-50 ${
                              practitionerTier === 'psychologist_gold'
                                ? 'border-2 border-[#D97706] bg-[#FFFBEB]'
                                : 'border-[#D8CBE6] bg-white hover:border-[#8D84A6]'
                            }`}
                          >
                            <strong className="block text-xs font-semibold text-[#92400E]">
                              Psychologist Gold / Premium
                            </strong>
                            <span className="mt-0.5 block text-[11px] text-[#6B6285]">
                              {canSelectGoldTier
                                ? 'Experienced (5+ yrs) · Eligible for Online, Offline & At Home (Premium)'
                                : 'Requires 5+ years experience & non-student status (or board promotion)'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <FieldLabel>Service modes offered (pick 1–3)</FieldLabel>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {SERVICE_MODE_OPTIONS.map((m) => {
                              const active = serviceModes.includes(m.key)
                              const locked = m.premium && practitionerTier !== 'psychologist_gold'
                              return (
                                <button
                                  key={m.key}
                                  type="button"
                                  disabled={locked}
                                  onClick={() => {
                                    setServiceModes((prev) =>
                                      prev.includes(m.key)
                                        ? prev.length > 1
                                          ? prev.filter((x) => x !== m.key)
                                          : prev
                                        : [...prev, m.key],
                                    )
                                  }}
                                  className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-medium transition-all disabled:opacity-45 ${
                                    active
                                      ? m.premium
                                        ? 'border-2 border-[#D97706] bg-[#FFFBEB] text-[#92400E]'
                                        : 'border-2 border-[#584787] bg-[#FCEBF0] text-[#231B38]'
                                      : 'border-[#D8CBE6] bg-white text-[#52496B] hover:border-[#8D84A6]'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                        <div>
                          <FieldLabel htmlFor="pf-fee" optional>
                            Session fee (₹ INR)
                          </FieldLabel>
                          <input
                            id="pf-fee"
                            inputMode="numeric"
                            maxLength={5}
                            className={`${INPUT} ${proMono.className}`}
                            placeholder="800"
                            value={sessionFeeInr}
                            onChange={(e) => setSessionFeeInr(e.target.value.replace(/\D/g, '').slice(0, 5))}
                          />
                          <p className="mt-1 text-[11px] text-[#6B6285]">Base consultation fee (max ₹20,000)</p>
                        </div>
                      </div>

                      {practitionerTier === 'psychologist_gold' && serviceModes.includes('at_home') && (
                        <div className="max-w-xs">
                          <FieldLabel htmlFor="pf-athome-fee" optional>
                            At Home premium extra fee (₹ INR)
                          </FieldLabel>
                          <input
                            id="pf-athome-fee"
                            inputMode="numeric"
                            maxLength={5}
                            className={`${INPUT} ${proMono.className}`}
                            placeholder="1000"
                            value={atHomeSurchargeInr}
                            onChange={(e) => setAtHomeSurchargeInr(e.target.value.replace(/\D/g, '').slice(0, 5))}
                          />
                          <p className="mt-1 text-[11px] text-[#B45309]">
                            Added automatically to your base fee for At Home (Premium) bookings.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Optional Practice Boosters */}
                    <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6285]">
                        Optional Practice Preferences
                      </p>

                      <div>
                        <FieldLabel optional>Therapeutic approaches</FieldLabel>
                        <div className="flex flex-wrap gap-1.5">
                          {THERAPEUTIC_APPROACHES.map((ap) => {
                            const active = therapeuticApproaches.includes(ap)
                            return (
                              <button
                                key={ap}
                                type="button"
                                onClick={() => toggleChip(therapeuticApproaches, setTherapeuticApproaches, ap)}
                                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? 'border-[#584787] bg-[#ECFDF5] text-[#047857]'
                                    : 'border-[#D8CBE6] bg-white text-[#52496B] hover:bg-[#F3ECF8]'
                                }`}
                              >
                                {ap}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E8DFEE] bg-white p-3">
                        <input
                          type="checkbox"
                          className="mt-0.5 size-4 shrink-0 accent-[#584787]"
                          checked={optInTalkNow}
                          onChange={(e) => setOptInTalkNow(e.target.checked)}
                        />
                        <span>
                          <strong className="block text-xs font-semibold text-[#231B38]">
                            Opt-in to occasional free 8–10 min &quot;Talk Now&quot; slots (7–11 PM IST)
                          </strong>
                          <span className="block text-xs text-[#6B6285]">
                            Zero commission in Phase 1; helps seekers convert to regular follow-up clients.
                          </span>
                        </span>
                      </label>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <FieldLabel htmlFor="pf-assoc" optional>
                            Association ID (IPS / IACP / APA)
                          </FieldLabel>
                          <input
                            id="pf-assoc"
                            className={INPUT}
                            placeholder="e.g. IACP Member #4120"
                            value={associationMembership}
                            onChange={(e) => setAssociationMembership(e.target.value)}
                          />
                        </div>
                        <div>
                          <FieldLabel htmlFor="pf-indem" optional>
                            Professional indemnity policy
                          </FieldLabel>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-[#584787]"
                              checked={hasIndemnity}
                              onChange={(e) => setHasIndemnity(e.target.checked)}
                            />
                            <input
                              id="pf-indem"
                              disabled={!hasIndemnity}
                              className={`${INPUT} disabled:bg-[#F3ECF8] disabled:text-[#8D84A6]`}
                              placeholder={hasIndemnity ? 'Insurer / Policy No.' : 'Tick if insured'}
                              value={indemnityPolicyNo}
                              onChange={(e) => setIndemnityPolicyNo(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <FieldLabel htmlFor="pf-bio" optional>
                          Short public bio
                        </FieldLabel>
                        <textarea
                          id="pf-bio"
                          rows={3}
                          maxLength={500}
                          className={`${INPUT} h-auto py-2.5`}
                          placeholder="Two lines about your practice and therapeutic style."
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                        />
                        <p className="mt-1 text-right text-xs text-[#6B6285]">{500 - bio.length} characters remaining</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================
                  STEP 4: PRACTICE SETTING, ADDRESSES & OPTIONAL PAYOUT
                 ============================================================ */}
              {step === 3 && (
                <>
                  <div className="border-b border-[#E8DFEE] pb-4">
                    <p className={`${proMono.className} text-[11px] font-medium text-[#584787]`}>STEP 4 OF 5</p>
                    <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[#231B38]">
                      Practice setting &amp; KYC addresses
                    </h1>
                    <p className="mt-1 text-sm text-[#52496B]">
                      Your residential address is used strictly for KYC and is never published. Clinic address is public only if you offer in-person visits.
                    </p>
                  </div>

                  <div className="mt-6 space-y-5">
                    <div>
                      <FieldLabel>Primary practice setting</FieldLabel>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {PRACTICE_SETTINGS.map((ps) => (
                          <button
                            key={ps.key}
                            type="button"
                            onClick={() => {
                              setPracticeSetting(ps.key)
                              if (ps.key === 'online_home' && !hasInPersonComponent) setSameAddress(true)
                            }}
                            className={`rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                              practiceSetting === ps.key
                                ? 'border-2 border-[#584787] bg-[#FCEBF0] text-[#231B38]'
                                : 'border-[#D8CBE6] bg-white text-[#52496B] hover:border-[#8D84A6]'
                            }`}
                          >
                            {ps.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-3">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#231B38]">
                        <Home className="size-4 text-[#584787]" /> Residential KYC address *{' '}
                        <span className="text-xs font-normal text-[#6B6285]">(Private · never shown to seekers)</span>
                      </p>
                      <input
                        className={INPUT}
                        placeholder="Address line 1 — flat / house no., street *"
                        value={resAddr.line1}
                        onChange={(e) => setResAddr({ ...resAddr, line1: e.target.value })}
                      />
                      <input
                        className={INPUT}
                        placeholder="Address line 2 — locality / landmark (Optional)"
                        value={resAddr.line2}
                        onChange={(e) => setResAddr({ ...resAddr, line2: e.target.value })}
                      />
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          className={INPUT}
                          placeholder="City *"
                          value={resAddr.city}
                          onChange={(e) => setResAddr({ ...resAddr, city: e.target.value })}
                        />
                        <select
                          className={INPUT}
                          value={resAddr.state}
                          onChange={(e) => setResAddr({ ...resAddr, state: e.target.value })}
                        >
                          <option value="">State *</option>
                          {STATES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                        <input
                          className={`${INPUT} ${proMono.className}`}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit PIN *"
                          value={resAddr.pincode}
                          onChange={(e) => setResAddr({ ...resAddr, pincode: e.target.value.replace(/\D/g, '') })}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E8DFEE] bg-white p-3.5">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-[#584787]"
                        checked={sameAddress}
                        onChange={(e) => setSameAddress(e.target.checked)}
                      />
                      <span>
                        <strong className="block text-sm font-medium text-[#231B38]">
                          My practice / tele-health base is the same as my residential address
                        </strong>
                        <span className="block text-xs text-[#6B6285]">
                          If checked, only your city and state appear publicly.
                        </span>
                      </span>
                    </label>

                    {(!sameAddress || hasInPersonComponent) && (
                      <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-3">
                        <p className="flex items-center gap-2 text-sm font-semibold text-[#231B38]">
                          <Building2 className="size-4 text-[#584787]" /> Clinic / Hospital establishment details
                        </p>
                        <div>
                          <FieldLabel htmlFor="pf-clinic-name" optional={!hasInPersonComponent}>
                            Clinic / Hospital name
                          </FieldLabel>
                          <input
                            id="pf-clinic-name"
                            className={INPUT}
                            placeholder="e.g. MindSpace Clinical Chamber"
                            value={clinicName}
                            onChange={(e) => setClinicName(e.target.value)}
                          />
                        </div>
                        {!sameAddress && (
                          <>
                            <input
                              className={INPUT}
                              placeholder="Clinic address line 1 — building / floor / road *"
                              value={profAddr.line1}
                              onChange={(e) => setProfAddr({ ...profAddr, line1: e.target.value })}
                            />
                            <input
                              className={INPUT}
                              placeholder="Clinic address line 2 — area, landmark (Optional)"
                              value={profAddr.line2}
                              onChange={(e) => setProfAddr({ ...profAddr, line2: e.target.value })}
                            />
                            <div className="grid gap-3 sm:grid-cols-3">
                              <input
                                className={INPUT}
                                placeholder="City *"
                                value={profAddr.city}
                                onChange={(e) => setProfAddr({ ...profAddr, city: e.target.value })}
                              />
                              <select
                                className={INPUT}
                                value={profAddr.state}
                                onChange={(e) => setProfAddr({ ...profAddr, state: e.target.value })}
                              >
                                <option value="">State *</option>
                                {STATES.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                              <input
                                className={`${INPUT} ${proMono.className}`}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="6-digit PIN *"
                                value={profAddr.pincode}
                                onChange={(e) => setProfAddr({ ...profAddr, pincode: e.target.value.replace(/\D/g, '') })}
                              />
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    <div>
                      <FieldLabel htmlFor="pf-upi" optional>
                        Payout UPI ID (activates after license audit)
                      </FieldLabel>
                      <input
                        id="pf-upi"
                        className={`${INPUT} ${proMono.className}`}
                        placeholder="e.g. doctor@okicici"
                        value={payoutUpi}
                        onChange={(e) => setPayoutUpi(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================
                  STEP 5: DOCUMENTS & DECLARATIONS
                 ============================================================ */}
              {step === 4 && (
                <>
                  <div className="border-b border-[#E8DFEE] pb-4">
                    <p className={`${proMono.className} text-[11px] font-medium text-[#584787]`}>STEP 5 OF 5</p>
                    <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[#231B38]">
                      Verification documents &amp; declarations
                    </h1>
                    <p className="mt-1 text-sm text-[#52496B]">
                      Accepted formats: PDF, JPG, PNG (max 5 MB; signature max 2 MB). Submitting grants immediate Provisional Workspace access.
                    </p>
                  </div>

                  <div className="mt-6 grid gap-3">
                    <DocDropzone
                      icon={<Lock className="size-4.5" />}
                      title="Government-issued photo ID"
                      required
                      hint="Masked Aadhaar, PAN card, Passport, or Voter ID"
                      file={docs.govt_id}
                      uploading={uploadingKind === 'govt_id'}
                      onPick={(f) => void pickDoc('govt_id', f)}
                    />
                    <DocDropzone
                      icon={<GraduationCap className="size-4.5" />}
                      title="Highest qualifying degree certificate"
                      required
                      hint={
                        isStudent
                          ? 'College bonafide / latest marksheet accepted for interns'
                          : 'Degree or provisional passing certificate from recognized university'
                      }
                      file={docs.degree}
                      uploading={uploadingKind === 'degree'}
                      onPick={(f) => void pickDoc('degree', f)}
                    />
                    <DocDropzone
                      icon={<ScanLine className="size-4.5" />}
                      title={
                        statutory.group === 'NMC'
                          ? 'State Medical Council / NMC certificate'
                          : statutory.group === 'RCI'
                            ? 'RCI Central Rehabilitation Register (CRR) card'
                            : 'NCAHP UID / Allied Council / Association ID'
                      }
                      required={statutory.licenseRequired}
                      hint={
                        statutory.licenseRequired
                          ? `Mandatory statutory registration proof for ${category}`
                          : 'Optional for Counselling Psychologists & Student Interns'
                      }
                      file={docs.license}
                      uploading={uploadingKind === 'license'}
                      onPick={(f) => void pickDoc('license', f)}
                    />
                    <DocDropzone
                      icon={<PenTool className="size-4.5" />}
                      title="Digital signature image"
                      required
                      hint="JPG or PNG under 2 MB on plain background"
                      file={docs.signature}
                      uploading={uploadingKind === 'signature'}
                      onPick={(f) => void pickDoc('signature', f)}
                    />
                    <DocDropzone
                      icon={<Building2 className="size-4.5" />}
                      title="Clinic / OPD establishment proof"
                      required={false}
                      hint="Optional — required only if requesting a verified physical clinic badge"
                      file={docs.clinic_proof}
                      uploading={uploadingKind === 'clinic_proof'}
                      onPick={(f) => void pickDoc('clinic_proof', f)}
                    />
                    <DocDropzone
                      icon={<FileCheck2 className="size-4.5" />}
                      title={
                        isStudent
                          ? 'Supervisor endorsement / internship letter'
                          : 'Malpractice insurance / work experience letter'
                      }
                      required={false}
                      hint="Optional supporting credential for faster verification"
                      file={docs.supporting_doc}
                      uploading={uploadingKind === 'supporting_doc'}
                      onPick={(f) => void pickDoc('supporting_doc', f)}
                    />
                  </div>

                  <div className="mt-5 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#52496B]">
                      Statutory &amp; Ethical Attestation *
                    </p>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#3B2D5C]">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-[#584787]"
                        checked={consentGoodStanding}
                        onChange={(e) => setConsentGoodStanding(e.target.checked)}
                      />
                      <span>
                        <strong>Good Standing Declaration:</strong> I confirm my documents are authentic and I have no active suspensions or disciplinary sanctions from NMC, RCI, NCAHP, or any medical/psychological board.
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#3B2D5C]">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-[#584787]"
                        checked={consentIndianLaws}
                        onChange={(e) => setConsentIndianLaws(e.target.checked)}
                      />
                      <span>
                        <strong>Indian Clinical &amp; Privacy Compliance:</strong> I agree to abide by the Mental Healthcare Act (MHCA) 2017, Telemedicine Practice Guidelines (including Schedule X / NDPS rules), DPDP Act 2023, and the{' '}
                        <Link href="/professional/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#584787] underline">
                          Practitioner Terms &amp; Compliance Policy ↗
                        </Link>
                        .
                      </span>
                    </label>
                  </div>
                </>
              )}

              {(err || docErr) && (
                <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{err || docErr}</span>
                </div>
              )}

              {/* Persistent Card Footer (stacked on small screens so primary button never clips) */}
              <div className="mt-7 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E8DFEE] pt-5">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={back}
                    className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#D8CBE6] bg-white px-4 text-sm font-medium text-[#3B2D5C] hover:bg-[#FAF6FB]"
                  >
                    <ArrowLeft className="size-4" /> Back
                  </button>
                ) : (
                  <Link
                    href="/professional/login"
                    className="inline-flex min-h-10 items-center justify-center sm:justify-start text-sm font-medium text-[#52496B] hover:text-[#231B38] no-underline"
                  >
                    Already registered? Sign in
                  </Link>
                )}

                <button
                  type="button"
                  onClick={continueStep}
                  disabled={busy}
                  className="inline-flex min-h-11.5 w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#584787] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#473772] disabled:opacity-50"
                >
                  {busy ? 'Saving…' : footerAction} <ArrowRight className="size-4 shrink-0" />
                </button>
              </div>
            </div>
          </main>

        {/* Subtle Corner Utility Links */}
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#6B6285]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3 text-[#059669]" /> Saved securely in PostgreSQL · KYC vault encrypted
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/professional/field-guide"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6B6285] hover:text-[#231B38] hover:underline no-underline"
            >
              Required vs Optional ↗
            </Link>
            <span>·</span>
            <Link
              href="/professional/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6B6285] hover:text-[#231B38] hover:underline no-underline"
            >
              Terms &amp; Conditions ↗
            </Link>
            <span>·</span>
            <Link
              href="/professional/login"
              className="font-medium text-[#584787] hover:underline no-underline"
            >
              Sign in
            </Link>
          </div>
        </footer>
      </div>
    </div>
  )
}

function DocDropzone({
  icon,
  title,
  hint,
  required,
  file,
  uploading = false,
  onPick,
}: {
  icon: React.ReactNode
  title: string
  hint: string
  required: boolean
  file: UploadedDocMeta | null
  uploading?: boolean
  onPick: (f: File | null) => void
}) {
  const isFailed = file?.processingStatus === 'failed'
  const isQueued = file?.processingStatus === 'queued' || file?.processingStatus === 'processing'

  return (
    <div
      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-lg border px-4 py-3.5 transition-colors ${
        isFailed
          ? 'border-[#FECACA] bg-[#FEF2F2]/80'
          : isQueued
            ? 'border-[#FDE68A] bg-[#FFFBEB]/70'
            : file
              ? 'border-[#A7F3D0] bg-[#ECFDF5]/60'
              : 'border-[1.5px] border-dashed border-[#D8CBE6] bg-[#FAF6FB] hover:border-[#8D84A6]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-lg border ${
            isFailed
              ? 'border-[#FECACA] bg-white text-[#DC2626]'
              : isQueued
                ? 'border-[#FDE68A] bg-white text-[#D97706]'
                : file
                  ? 'border-[#A7F3D0] bg-white text-[#059669]'
                  : 'border-[#E8DFEE] bg-white text-[#52496B]'
          }`}
        >
          {uploading ? (
            <Loader2 className="size-4.5 animate-spin text-[#584787]" />
          ) : isFailed ? (
            <AlertCircle className="size-4.5" />
          ) : file ? (
            <Check className="size-4.5" />
          ) : (
            icon
          )}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#231B38]">
            {title}{' '}
            {required ? (
              <span className="text-[#DC2626]">*</span>
            ) : (
              <span className="text-xs font-normal text-[#6B6285]">(Optional)</span>
            )}
          </p>
          <p className={`truncate text-xs ${isFailed ? 'text-[#B91C1C]' : 'text-[#6B6285]'}`}>
            {uploading
              ? 'Uploading & validating magic bytes via KYC worker…'
              : isFailed
                ? `${file.name} — failed${file.processingError ? `: ${file.processingError}` : ' (remove & re-upload)'}`
                : file
                  ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)${file.remoteKey ? ' · stored' : isQueued ? ' · processing…' : ''}`
                  : hint}
          </p>
        </div>
      </div>

      {file ? (
        <button
          type="button"
          onClick={() => onPick(null)}
          className={`min-h-10 w-full sm:w-auto shrink-0 rounded-lg border px-3.5 py-2 text-xs font-medium ${
            isFailed
              ? 'border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]'
              : 'border-[#D8CBE6] bg-white text-[#3B2D5C] hover:bg-[#FAF6FB]'
          }`}
        >
          {isFailed ? 'Remove & retry' : 'Remove'}
        </button>
      ) : (
        <label className={`inline-flex min-h-10 w-full sm:w-auto shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D8CBE6] bg-white px-3.5 py-2 text-xs font-medium text-[#231B38] hover:bg-[#F3ECF8] ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
          <UploadCloud className="size-3.5 text-[#584787]" />
          {uploading ? 'Uploading…' : 'Upload'}
          <input
            type="file"
            accept={title.toLowerCase().includes('signature') ? 'image/png,image/jpeg' : '.pdf,image/png,image/jpeg'}
            className="hidden"
            onChange={(e) => {
              onPick(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>
      )}
    </div>
  )
}
