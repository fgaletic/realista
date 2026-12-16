import React from "react";
import axios from "axios";
import UserContext from "../../context/UserContext";

import {useForm} from "react-hook-form";
import { Link } from "react-router-dom";
import {useContext} from "react";


import styles from "../../pages/login/Login.module.css"
import login_foto from "../../assets/login_foto.jpg"


const LoginForm = () =>{
    const {register, handleSubmit,setError,reset,formState:{errors}} = useForm({
    defaultValues: {
        email: "demo@realista.example",
        password: "Demo1234"
    }
});
    const {user,onLogin} = useContext(UserContext);

return (
    <div className={styles.container}>

        <div className={styles.image_container}>
            <div className={styles.text_login}><span>Login</span></div>
            <img className={styles.img} src={login_foto} alt="login imagen"/>
        </div>


        <div className={styles.form_container}>
            <form onSubmit={handleSubmit(onLogin)}>
                    <div style={{ marginBottom: "20px", textAlign: "center" }}>
    <strong>¡Prueba Realista!</strong>
    <p>
        Para acceder a la demo, pulsa Iniciar sesión
        sin modificar las credenciales.
    </p>
</div>
                <div className={styles.input}>
                    <label>Email</label>
                    <input {...register("email",{required:"El email es requerido"})} />
                </div>

                <div className={styles.input}>
                    <label>Contraseña</label>
                    <input type="password"{...register("password",{required:"La contraseña es requerida"})} />
                </div>

                <button className={styles.form_button} type="submit"><span>Iniciar sesión</span></button>
                

                <Link to="/register">
                <div className={styles.register}>
                <button className={styles.register_button}><span>{`¿Nuevo aquí? ¡Regístrate ahora!`}</span></button>
                </div>
                </Link>
                
            </form>
        </div>
    </div>

    
    
);


};




export default LoginForm;