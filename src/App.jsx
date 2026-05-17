import { useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  ShoppingBag,
  Star,
  MessageCircle,
  CreditCard,
  User,
  X,
  Plus,
  ShieldCheck,
  RefreshCw
} from 'lucide-react'
import './App.css'

const API = 'http://localhost:4000'
const socket = io(API)

const services = [
  {
    id: 1,
    title: 'Ngủ cùng cho đỡ cô đơn',
    price: 300000,
    icon: '🛌',
    color: '#FFD6E7',
    desc: 'Companion đến nhà, tạo không gian an toàn và thư giãn trước khi ngủ.'
  },
  {
    id: 2,
    title: 'Chạy deadline cùng',
    price: 250000,
    icon: '💻',
    color: '#C7F9FF',
    desc: 'Có người thức cùng, nhắc nhở nhẹ và giữ mood tập trung.'
  },
  {
    id: 3,
    title: 'Mood healing',
    price: 400000,
    icon: '🌙',
    color: '#DCCFFF',
    desc: 'Nến thơm, trà nóng, playlist, trò chuyện nhẹ và healing.'
  },
  {
    id: 4,
    title: 'Dọn nhà lúc bạn nghỉ',
    price: 200000,
    icon: '🧹',
    color: '#FFF0B8',
    desc: 'Dọn nhẹ không gian sống khi bạn thư giãn.'
  }
]

const addons = [
  { id: 1, title: 'Mang loa phát nhạc', price: 50000 },
  { id: 2, title: 'Setup nến thơm', price: 70000 },
  { id: 3, title: 'Trà & cacao nóng', price: 40000 },
  { id: 4, title: 'Boardgame', price: 60000 },
  { id: 5, title: 'Dọn phòng nhẹ', price: 120000 }
]

const paymentMethods = [
  { id: 'mbbank', label: 'MB Bank', account: '0971337926', bank: 'MB Bank', owner: 'NGUYEN THANH LAM' }
]

const tags = ['healing', 'quiet', 'warm', 'music', 'tea', 'reading', 'talkative', 'gamer']

const timeSlots = ['19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00']

function money(n) {
  return Number(n || 0).toLocaleString('vi-VN') + 'đ'
}

export default function App() {
  const [companions, setCompanions] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState([])
  const [selectedCompanion, setSelectedCompanion] = useState(null)
  const [selectedService, setSelectedService] = useState(null)
  const [cart, setCart] = useState([])
  const [selectedAddons, setSelectedAddons] = useState([])
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0].id)
  const [paymentInfo, setPaymentInfo] = useState(null)
  const [showCart, setShowCart] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' })
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  })
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Chào bạn, mình có thể tư vấn gói phù hợp nhé.' }
  ])
  const [message, setMessage] = useState('')
  const [checkout, setCheckout] = useState({
    date: '',
    time: '',
    address: '',
    note: '',
    screenshotData: ''
  })

  const timeSlotColors = ['#FFD6E7', '#C7F9FF', '#E8F7FF', '#FFEAC2', '#F0F7FF', '#D8F3FF', '#DFF7E8']

  async function loadData() {
    try {
      setApiError('')
      setLoading(true)

      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const companionsPromise = fetch(`${API}/companions`)
      const bookingsPromise = token
        ? fetch(`${API}/bookings`, { headers })
        : Promise.resolve({ json: async () => [] })

      const [companionsRes, bookingsRes] = await Promise.all([companionsPromise, bookingsPromise])

      const companionsData = await companionsRes.json()
      const bookingsData = await bookingsRes.json()

      setCompanions(Array.isArray(companionsData) ? companionsData : [])
      setBookings(Array.isArray(bookingsData) ? bookingsData : [])
    } catch (error) {
      setApiError('Không kết nối được backend. Kiểm tra terminal node server.js.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (storedToken) {
      setToken(storedToken)
    }
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [token])

  useEffect(() => {
    socket.on('chat-message', (msg) => {
      setMessages((prev) => [...prev, msg])
    })

    return () => {
      socket.off('chat-message')
    }
  }, [])

  const filteredCompanions = useMemo(() => {
    return companions.filter((c) => {
      const textMatch =
        !query ||
        c.name?.toLowerCase().includes(query.toLowerCase()) ||
        c.bio?.toLowerCase().includes(query.toLowerCase())

      const allTags = [...(c.personality || []), ...(c.hobbies || [])]

      const tagMatch =
        selectedTags.length === 0 ||
        selectedTags.some((tag) => allTags.includes(tag))

      return textMatch && tagMatch
    })
  }, [companions, query, selectedTags])

  const total =
    (selectedService?.price || 0) +
    (selectedCompanion?.price || 0) +
    selectedAddons.reduce((sum, item) => sum + item.price, 0)

  function toggleTag(tag) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    )
  }

  function addService(service) {
    setSelectedService(service)
    setCart([service])
    setShowCart(true)
  }

  function chooseCompanion(companion) {
    setSelectedCompanion(companion)
  }

  function addCompanionToCart(companion) {
    setSelectedCompanion(companion)
    setShowCart(true)
  }

  function isCompanionBooked(companionId) {
    return bookings.some(
      (b) => b.companionId === companionId && (b.status === 'pending_payment' || b.status === 'paid')
    )
  }

  function toggleAddon(addon) {
    setSelectedAddons((prev) =>
      prev.find((x) => x.id === addon.id)
        ? prev.filter((x) => x.id !== addon.id)
        : [...prev, addon]
    )
  }

  async function createBooking(status = 'pending') {
    if (!selectedService) return alert('Bạn chưa chọn dịch vụ.')
    if (!selectedCompanion) return alert('Bạn chưa chọn companion.')
    if (!checkout.date || !checkout.time || !checkout.address) {
      return alert('Chọn ngày, giờ và nhập địa chỉ.')
    }

    const body = {
      serviceTitle: selectedService.title,
      servicePrice: selectedService.price,
      companionId: selectedCompanion._id,
      companionName: selectedCompanion.name,
      addons: selectedAddons.map((a) => a.title),
      date: `${checkout.date} ${checkout.time}`,
      address: checkout.address,
      note: checkout.note,
      total,
      status
    }

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      if (!res.ok) throw new Error('Booking failed')

      alert('Đặt lịch thành công. Booking đã lưu vào MongoDB.')

      setCart([])
      setSelectedAddons([])
      setSelectedService(null)
      setSelectedCompanion(null)
      setCheckout({ date: '', time: '', address: '', note: '', screenshotData: '' })
      setShowCart(false)

      loadData()
    } catch (error) {
      alert('Không thể tạo booking. Kiểm tra backend /bookings.')
    }
  }

  async function createPayment() {
    if (!selectedService) return alert('Bạn chưa chọn dịch vụ.')
    if (!selectedCompanion) return alert('Bạn chưa chọn companion.')
    if (!checkout.date || !checkout.time || !checkout.address) {
      return alert('Chọn ngày, giờ và nhập địa chỉ.')
    }
    if (!checkout.screenshotData) {
      return alert('Vui lòng tải lên ảnh chụp màn hình giao dịch để xác thực thanh toán.')
    }

    if (!token) {
      alert('Vui lòng đăng nhập để thanh toán.')
      setShowAuth(true)
      return
    }

    try {
      const res = await fetch(`${API}/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          method: paymentMethod,
          booking: {
            serviceTitle: selectedService.title,
            servicePrice: selectedService.price,
            companionId: selectedCompanion._id,
            companionName: selectedCompanion.name,
            addons: selectedAddons.map((a) => a.title),
            date: `${checkout.date} ${checkout.time}`,
            address: checkout.address,
            note: checkout.note,
            screenshotProof: checkout.screenshotData,
            total
          }
        })
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Payment failed')
      }

      if (data.payment) {
        setPaymentInfo(data)
        setShowCart(true)
        return
      }

      throw new Error('Payment initialization failed')
    } catch (error) {
      alert('Không thể khởi tạo thanh toán. Vui lòng thử lại.')
    }
  }

  async function confirmPayment() {
    if (!paymentInfo?.payment?.id) return

    try {
      const res = await fetch(`${API}/payments/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ paymentId: paymentInfo.payment.id })
      })

      if (!res.ok) throw new Error('Confirm failed')

      const data = await res.json()
      alert('Thanh toán đã được xác nhận. Booking hoàn tất!')
      setPaymentInfo(null)
      setSelectedService(null)
      setSelectedCompanion(null)
      setSelectedAddons([])
      setCheckout({ date: '', time: '', address: '', note: '', screenshotData: '' })
      setShowCart(false)
      loadData()
    } catch (error) {
      alert('Không thể xác nhận thanh toán. Vui lòng thử lại.')
    }
  }

  function sendMessage() {
    if (!message.trim()) return

    const msg = {
      from: 'me',
      text: message
    }

    setMessages((prev) => [...prev, msg])
    socket.emit('chat-message', msg)

    setMessage('')
  }

  function logout() {
    setToken('')
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setBookings([])
    setShowAuth(false)
  }

  async function handleAuthSubmit() {
    const url = `${API}/auth/${authMode}`
    const payload = {
      email: authForm.email,
      password: authForm.password
    }

    if (authMode === 'register') {
      payload.name = authForm.name
    }

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()

      if (!res.ok) {
        return alert(data.error || 'Đăng nhập/đăng ký thất bại')
      }

      setUser(data.user)
      setToken(data.token)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setShowAuth(false)
      setAuthForm({ name: '', email: '', password: '' })
      loadData()
    } catch (error) {
      alert('Không thể kết nối đến server auth.')
    }
  }

  if (loading) {
    return <div className="loading">Đang tải Bạn đến chơi nhà...</div>
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Bạn đến chơi nhà</div>

        <div className="searchBox">
          <Search size={18} />
          <input
            placeholder="Tìm companion, vibe, sở thích..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <button className="iconBtn" onClick={() => setShowCart(true)}>
          <ShoppingBag size={20} />
          {(selectedService || selectedAddons.length > 0) && (
            <span>{1 + selectedAddons.length}</span>
          )}
        </button>

        <button className="loginBtn" onClick={() => setShowAuth(true)}>
          <User size={18} />
          {user ? user.name : 'Đăng nhập'}
        </button>
      </header>

      {apiError && (
        <div className="terms">
          <h2>Lỗi kết nối</h2>
          <p>{apiError}</p>
          <button className="primary" onClick={loadData}>
            <RefreshCw size={18} />
            Thử lại
          </button>
        </div>
      )}

      <section className="hero">
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}>
          <p className="logo">AIRBNB STYLE COMPANION APP</p>
          <h1>Đặt người đến chơi, nghỉ ngơi cùng bạn.</h1>
          <p>
            Chọn companion theo gu, sở thích, vibe và đặt lịch như Airbnb —
            nhưng dành cho companionship, healing và hỗ trợ tinh thần.
          </p>

          <div className="heroButtons">
            <button className="primary" onClick={() => setShowCart(true)}>
              Bắt đầu đặt lịch
            </button>

            <button className="secondary" onClick={loadData}>
              Làm mới dữ liệu
            </button>
          </div>
        </motion.div>

        <motion.div
          className="heroEmoji"
          animate={{ y: [0, -12, 0], rotate: [0, 4, -4, 0] }}
          transition={{ repeat: Infinity, duration: 4 }}
        >
          🏠
        </motion.div>
      </section>

      <section>
        <div className="sectionHeader">
          <h2>Chọn gu của bạn</h2>
          <span>Matching theo personality</span>
        </div>

        <div className="tagRow">
          {tags.map((tag) => (
            <button
              key={tag}
              className={selectedTags.includes(tag) ? 'tag active' : 'tag'}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="sectionHeader">
          <h2>Dịch vụ</h2>
          <span>{services.length} gói</span>
        </div>

        <div className="grid">
          {services.map((s) => (
            <motion.div
              className="card serviceCard"
              key={s.id}
              style={{ background: s.color }}
              whileHover={{ y: -8, scale: 1.02 }}
              onClick={() => setSelectedService(s)}
            >
              <div className="emoji">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>

              <div className="cardBottom">
                <b>{money(s.price)}</b>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    addService(s)
                  }}
                >
                  <Plus size={16} /> Thêm
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section>
        <div className="sectionHeader">
          <h2>Companion phù hợp</h2>
          <span>{filteredCompanions.length} người</span>
        </div>

        <div className="grid">
          {filteredCompanions.map((c) => (
            <motion.div
              className="card profileCard"
              key={c._id}
              whileHover={{ y: -8, scale: 1.02 }}
              onClick={() => chooseCompanion(c)}
            >
              <img src={c.avatar} />
              <h3>
                {c.name}, {c.age}
              </h3>
              <p>{c.bio}</p>

              <div className="rating">
                <Star size={16} fill="currentColor" /> {c.rating || 4.9}
              </div>

              <div className="tagRow small">
                {[...(c.personality || []), ...(c.hobbies || [])].map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>

              <div className="cardBottom">
                <b>{money(c.price)}</b>
                {isCompanionBooked(c._id) ? (
                  <button disabled style={{ backgroundColor: '#ef4444', cursor: 'not-allowed' }}>
                    Đã có book
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      addCompanionToCart(c)
                    }}
                  >
                    Chọn
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section>
        <div className="sectionHeader">
          <h2>Tiện ích thêm</h2>
          <span>Chọn thêm khi checkout</span>
        </div>

        <div className="addonGrid">
          {addons.map((a) => (
            <button
              key={a.id}
              className={selectedAddons.find((x) => x.id === a.id) ? 'addon active' : 'addon'}
              onClick={() => toggleAddon(a)}
            >
              <span>{a.title}</span>
              <b>{money(a.price)}</b>
            </button>
          ))}
        </div>
      </section>

      <section className="history">
        <div className="sectionHeader" style={{ marginTop: 0 }}>
          <h2>Lịch sử booking</h2>
          <span>{bookings.length} booking</span>
        </div>

        {bookings.length === 0 ? (
          <p>Chưa có booking nào.</p>
        ) : (
          bookings.slice(0, 5).map((b) => (
            <div className="cartBlock" key={b._id}>
              <h4>{b.serviceTitle}</h4>
              <p>
                {b.companionName} — {money(b.total)} — {b.status}
              </p>
              <p>{b.date}</p>
            </div>
          ))
        )}
      </section>

      <section className="terms">
        <ShieldCheck />
        <h2>Điều khoản & An toàn</h2>
        <ul>
          <li>Không cung cấp dịch vụ tình dục.</li>
          <li>Không tiếp xúc nhạy cảm.</li>
          <li>Companion cần xác minh danh tính.</li>
          <li>Khách hàng có quyền hủy nếu thấy không an toàn.</li>
          <li>Chat và thanh toán thật sẽ tích hợp ở bản production.</li>
        </ul>
      </section>

      <button className="chatFloat" onClick={() => setChatOpen(true)}>
        <MessageCircle />
      </button>

      <AnimatePresence>
        {selectedCompanion && !showCart && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
            >
              <button className="close" onClick={() => setSelectedCompanion(null)}>
                <X />
              </button>

              <img className="modalImg" src={selectedCompanion.avatar} />

              <h2>
                {selectedCompanion.name}, {selectedCompanion.age}
              </h2>

              <p>{selectedCompanion.bio}</p>
              <p>
                <b>Giá:</b> {money(selectedCompanion.price)}
              </p>
              {isCompanionBooked(selectedCompanion._id) ? (
                <button disabled style={{ backgroundColor: '#ef4444', cursor: 'not-allowed', width: '100%' }}>
                  Companion này hiện đã có khách hàng khác
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={() => addCompanionToCart(selectedCompanion)}
                >
                  Chọn companion này vào giỏ
                </button>
              )}
            </motion.div>
          </motion.div>
        )}

        {showAuth && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="modal auth" initial={{ y: 30 }} animate={{ y: 0 }}>
              <button className="close" onClick={() => setShowAuth(false)}>
                <X />
              </button>

              <div className="authHeader">
                <button
                  className={authMode === 'login' ? 'tab active' : 'tab'}
                  onClick={() => setAuthMode('login')}
                >
                  Đăng nhập
                </button>
                <button
                  className={authMode === 'register' ? 'tab active' : 'tab'}
                  onClick={() => setAuthMode('register')}
                >
                  Đăng ký
                </button>
              </div>

              {authMode === 'register' && (
                <input
                  placeholder="Họ và tên"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
              )}

              <input
                placeholder="Email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              />
              <input
                placeholder="Mật khẩu"
                type="password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              />
              <button className="primary" onClick={handleAuthSubmit}>
                {authMode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </button>

              {user && (
                <button className="secondary" onClick={logout}>
                  Đăng xuất
                </button>
              )}
            </motion.div>
          </motion.div>
        )}

        {showCart && (
          <motion.div className="cart" initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }}>
            <button className="close" onClick={() => setShowCart(false)}>
              <X />
            </button>

            <h2>Checkout</h2>

            <div className="cartBlock">
              <h4>Dịch vụ</h4>
              {selectedService ? (
                <p>
                  {selectedService.title} — {money(selectedService.price)}
                </p>
              ) : (
                <p>Chưa chọn dịch vụ</p>
              )}
            </div>

            <div className="cartBlock">
              <h4>Companion</h4>
              {selectedCompanion ? (
                <p>
                  {selectedCompanion.name} — {money(selectedCompanion.price)}
                </p>
              ) : (
                <p>Chưa chọn companion</p>
              )}
            </div>

            <div className="cartBlock">
              <h4>Tiện ích</h4>
              {selectedAddons.length === 0 && <p>Chưa chọn tiện ích.</p>}
              {selectedAddons.map((a) => (
                <p key={a.id}>
                  {a.title} — {money(a.price)}
                </p>
              ))}
            </div>

            <div className="calendarBox">
              <h4>Chọn ngày</h4>

              <input
                type="date"
                value={checkout.date}
                onChange={(e) =>
                  setCheckout({
                    ...checkout,
                    date: e.target.value,
                    time: ''
                  })
                }
              />

              {checkout.date && (
                <>
                  <h4 style={{ marginTop: 16 }}>Chọn giờ</h4>

                  <div className="timeGrid">
                    {timeSlots.map((slot, index) => (
                      <button
                        key={slot}
                        className={checkout.time === slot ? 'timeSlot active' : 'timeSlot'}
                        style={{
                          backgroundColor: checkout.time === slot ? '#3b82f6' : timeSlotColors[index % timeSlotColors.length],
                          color: checkout.time === slot ? '#fff' : '#1f2937',
                          borderColor: checkout.time === slot ? '#1d4ed8' : '#cbd5e1'
                        }}
                        onClick={() =>
                          setCheckout({
                            ...checkout,
                            time: slot
                          })
                        }
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <input
              placeholder="Địa chỉ"
              value={checkout.address}
              onChange={(e) => setCheckout({ ...checkout, address: e.target.value })}
            />

            {checkout.address && (
              <div className="mapPreview">
                <h4>Xem bản đồ</h4>
                <iframe
                  title="Google Maps preview"
                  width="100%"
                  height="180"
                  frameBorder="0"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(checkout.address)}&output=embed`}
                  allowFullScreen
                />
              </div>
            )}

            <textarea
              placeholder="Ghi chú"
              value={checkout.note}
              onChange={(e) => setCheckout({ ...checkout, note: e.target.value })}
            />

            <h2>Tổng: {money(total)}</h2>

            <div className="screenshotUpload">
              <label>
                Ảnh chụp giao dịch (bắt buộc để xác thực thanh toán):
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files && e.target.files[0]
                    if (!file) {
                      setCheckout({ ...checkout, screenshotData: '' })
                      return
                    }
                    const reader = new FileReader()
                    reader.onload = () => {
                      setCheckout({ ...checkout, screenshotData: reader.result || '' })
                    }
                    reader.readAsDataURL(file)
                  }}
                />
              </label>
              {checkout.screenshotData && (
                <div className="screenshotPreview">
                  <img src={checkout.screenshotData} alt="Screenshot proof" />
                </div>
              )}
            </div>

            {!paymentInfo ? (
              <>
                <div className="paymentMethods">
                  <h4>Phương thức thanh toán</h4>
                  <div className="tagRow small">
                    {paymentMethods.map((method) => (
                      <button
                        key={method.id}
                        className={paymentMethod === method.id ? 'tag active' : 'tag'}
                        onClick={() => setPaymentMethod(method.id)}
                      >
                        {method.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button className="payBtn" onClick={createPayment}>
                  <CreditCard size={18} /> Thanh toán & đặt lịch
                </button>
              </>
            ) : (
              <div className="paymentSummary">
                <h4>Thanh toán mobile banking</h4>
                <p>Chuyển khoản theo thông tin bên dưới:</p>
                <div className="cartBlock">
                  <p>
                    <b>Phương thức:</b> {paymentInfo.payment.method}
                  </p>
                  {paymentInfo.payment.instructions?.account && (
                    <p>
                      <b>Số tài khoản / ví:</b> {paymentInfo.payment.instructions.account}
                    </p>
                  )}
                  {paymentInfo.payment.instructions?.bank && (
                    <p>
                      <b>Ngân hàng / ví:</b> {paymentInfo.payment.instructions.bank}
                    </p>
                  )}
                  {paymentInfo.payment.instructions?.owner && (
                    <p>
                      <b>Chủ tài khoản:</b> {paymentInfo.payment.instructions.owner}
                    </p>
                  )}
                  <p>
                    <b>Số tiền:</b> {money(paymentInfo.payment.amount)}
                  </p>
                  <p>
                    <b>Nội dung chuyển khoản:</b> {paymentInfo.payment.transactionId}
                  </p>
                </div>

                <button className="primary" onClick={confirmPayment}>
                  Xác nhận tôi đã thanh toán
                </button>
              </div>
            )}
          </motion.div>
        )}

        {chatOpen && (
          <motion.div className="chatBox" initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <button className="close" onClick={() => setChatOpen(false)}>
              <X />
            </button>

            <h3>Chat tư vấn</h3>

            <div className="messages">
              {messages.map((m, i) => (
                <div key={i} className={m.from === 'me' ? 'msg me' : 'msg'}>
                  {m.text}
                </div>
              ))}
            </div>

            <div className="chatInput">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Nhập tin nhắn..."
              />

              <button onClick={sendMessage}>Gửi</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}