const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./connection');
const User = require('./schemas/users');
const RealEstate = require('./schemas/realestate');

const demoUser = {
    name: 'Realista Demo',
    email: 'demo@realista.example',
    password: 'Demo1234'
};
const demoRealEstates = require('./seedData');

async function seed() {

    try {

        await connectDB();

        if (mongoose.connection.readyState !== 1) {
            throw new Error('Database connection failed');
        }

        const existingUser = await User.findOne({
            email: demoUser.email
        });

        let createdUser;

        if (!existingUser) {
            createdUser = await User.create(demoUser);
            console.log('User created successfully');
        } else {
            createdUser = existingUser;
            console.log('User already exists');
        }

        console.log('User ID:', createdUser._id);

        for (const inmueble of demoRealEstates) {

   const existingRealEstate = await RealEstate.findOne({
    seedId: inmueble.seedId
});

    if (!existingRealEstate) {

        await RealEstate.create({
            ...inmueble,
            user: createdUser._id
        });

        console.log('Real estate created successfully');

   } else {

    await RealEstate.updateOne(
        { _id: existingRealEstate._id },
        { $set: inmueble }
    );

    console.log('Real estate updated successfully');

}
}
    } catch (error) {

        console.error('Seed failed:', error);
        process.exitCode = 1;

    } finally {

        await disconnectDB();

    }
}

seed();