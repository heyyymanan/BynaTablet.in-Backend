import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },

        company: {
            type: String,
            required: true
        },

        short_description: {
            type: String,
            required: true
        },

        images: {
            type: [String], // Array of image URLs
            required: true
        },

        remedy_for: {
            type: [String], // e.g. ["acne", "dandruff"]
            required: true
        },
        key_benefits: {
            type: [String],
            required: true
        },
        safety_info: {
            type: [String],
            required: true
        },


        category: {
            type: String, // e.g. "hair", "skin", "body"
            required: false,
            default: ""
        },

        dosage: {
            type: String,
            required: true
        },


        variants: [
            {
                sku: {
                    type: String,
                    required: true,
                    unique: true
                },
                length: {
                    type: String,
                    required: true
                },
                breadth: {
                    type: String,
                    required: true
                },
                height: {
                    type: String,
                    required: true
                },
                weight: {
                    type: String,
                    required: true
                },
                size: {
                    type: String, // e.g. "100ml", "Large"
                    required: true
                },
                price: {
                    type: Number,
                    required: true
                },
                stock: {
                    type: Number,
                    default: 0
                },
                discount: {
                    type: Number,
                    default: 0 // percentage
                },
                ingredients: {
                    type: String,
                    required: true
                },
            }
        ],

        mainPageSection: {
            type: [String],
            default: ['featured', 'featured']
        },

        isAvailable: {
            type: Boolean,
            default: true
        },

        isShowing: {
            type: Boolean,
            default: true
        },

        rating: {
            type: Number,
            default: 0
        },

        reviews: [
            {
                userId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'User'
                },
                name: { // Added name field for display
                    type: String,
                    required: true
                },
                comment: String,
                rating: {
                    type: Number,
                    min: 1,
                    max: 5
                },
                createdAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ]

    },
    { timestamps: true }
);

productSchema.set('toJSON', {
    versionKey: false,
    transform: (doc, ret) => {
        ret._id = ret._id.toString();
        delete ret.__v;
        return ret;
    }
});

export const Product = mongoose.model('Product', productSchema);
