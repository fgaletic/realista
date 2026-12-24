const { Schema, model } = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    password: { type: String, required: true },
    location: { type: String },
    street: { type: String },
    streetNumber: { type: String },
    postalCode: { type: String },
    province: { type: String },
    aboutMe: { type: String },
    datestamp: { type: Date, default: Date.now },
    isValidated: { type: Boolean, default: true },
});

userSchema.pre('save', async function () {
    const user = this;

    if (!user.isModified('password')) return;

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
});


userSchema.methods.generateJWT=function() {
    const today = new Date();
    const expirationDate= new Date();

    expirationDate.setDate(today.getDate()+60);

    let payload ={
        id:this._id,
        name:this.name,
        email:this.email,
    };
    return jwt.sign(payload,secret,{
        expiresIn:parseInt(expirationDate.getTime()/1000,10)
    })
    
}

const User = model('user', userSchema);

module.exports = User;