import { Document, model, Schema } from "mongoose"
export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    role: "user" | "admin" | "owner";
    createdAt: Date;
    updatedAt: Date;

}
const UserSchema = new Schema<IUser>({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unqiue: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    phone: {
        type: String,
        unqiue: true,
        trim: true,
        minlength: 6
    },
    role: {
        type: String,
        required: true,
        trim: true,
        enum: ["user", "admin", "owner"],
        default: "user"
    }
}, { timestamps: true })

// remove password for json
UserSchema.set("toJSON" , {
    transform : (doc , ret) => {
        delete ret.password ;
        return ret ;
    }
})


export const User = model<IUser>("User" , UserSchema) ;