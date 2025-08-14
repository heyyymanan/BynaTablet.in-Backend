const addressSchema = new mongoose.Schema({
  firstname: { type: String, required: false, default: "" },
  lastname: { type: String, required: false, default: "" },
  email: { 
    type: String, 
    required: false, 
    default: "", 
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format'] 
  },
  phone: { 
    type: String, 
    required: false, 
    default: "", 
    match: [/^[6-9]\d{9}$/, 'Invalid Indian phone number'] 
  },
  fulladdress: { type: String, required: false, default: "" },
  landmark: { type: String, required: false, default: "" },
  city: { type: String, required: false, default: "" },
  state: { type: String, required: false, default: "" },
  pincode: { 
    type: String, 
    required: false, 
    default: "", 
    match: [/^\d{6}$/, 'Invalid Indian pincode'] 
  },
  country: { type: String, required: false, default: "India" },
  tag: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });



export const Address = mongoose.model("Address", addressSchema)