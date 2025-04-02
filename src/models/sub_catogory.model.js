import mongoose from "mongoose";


const subCatogorySchema = new mongoose.Schema(
    {
        parent_id:{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Catogory"
        },
        name:{
            type:String,
            required: true
        },
        description:{
            type:String,
            required:false
        },
    }, {timestamps:true}
)

export const SubCatogorySchema= mongoose.model("SubCatogorySchema", subCatogorySchema);