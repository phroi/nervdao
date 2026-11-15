'use client'
import {  Lightbulb } from "lucide-react";
import React from "react";

import styled from 'styled-components';
const Info = styled.div`
    width:480px;
    padding:0 16px
    h4{
        font-size:18px;
        font-weight:700;
        color:#fff;
        margin:10px 0;
        line-height:22px;
    }
    p{
        font-weight:400;
        line-height:20px;
        font-size:14px;
        color:#FFFFFFCC;
        margin:10px auto;
    }
    ul{
        list-style:disc;
        background:#FFFFFF0D;
        padding:4px 8px 4px 24px;
        border-radius:4px;
        line-height:20px;
        font-size:14px
    }
    li{
        padding:5px 0
    }
    /* Each state in its badge's color: purple while converting, emerald once some is ready.
       NervDAO's config redefines purple, which leaves no CSS variable, so its 400 is spelled. */
    li.none::marker, li.none strong{
        /* purple-300, a step lighter than the badge's 400: on the list's lighter ground the 400
           measured 4.47:1, under WCAG AA's 4.5. */
        color: #aa95ff;
    }
    li.some::marker, li.all::marker, li.all strong{
        color: var(--color-emerald-400);
    }
    /* Partially collectable as its badge: Converting's purple fading into Collectable's emerald. */
    li.some strong{
        background-image: linear-gradient(90deg, #aa95ff, var(--color-emerald-400));
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
    }
    /* A request's ways to convert, in the accent cyan (NervDAO's configured cyan-400). */
    li.way::marker, li.way strong{
        color: #47fff6;
    }
    a{
        display:flex;
        color:  #00FAED;
        padding:10px 0;
        margin-top:10px;
        font-size:16px;
        align-items:center
    }
    .tips{
        border:1px solid #3CFF97;
        background: #3CFF971F;
        padding:12px 16px;
        border-radius:8px;
        color:#fff;
        margin:10px 0;
        h5{
            display:flex;
            align-items:center;
            font-size:14px;
            line-height:20px;
            font-weight:700
        }
    }
    @media (max-width: 640px) {
        width:100%;
        padding:0
    }
        
`;

interface IckbOrderInfoProps {
    whatAreActiveOrders: string;
    desc: string;
    /** Labelled items; the tone is the li's class, each with its color above. */
    states: { state: "none" | "some" | "all" | "way"; label: string; desc: string }[];
    /** A tip box, when the info has one. */
    tip?: string;
    tipDesc?: string;
}

export function IckbOrderInfo(props: IckbOrderInfoProps) {
    return (


        <Info >
            <h4>{props.whatAreActiveOrders}</h4>
            <p>{props.desc}</p>
            <ul>
                {props.states.map(({ state, label, desc }) => (
                    <li key={label} className={state}><strong>{label}</strong>{desc}</li>
                ))}
            </ul>
            {props.tipDesc && (
                <div className="tips">
                    <h5><Lightbulb size={18} /> {props.tip}</h5>
                    <p>{props.tipDesc}</p>
                </div>
            )}

        </Info>


    )
}

export default IckbOrderInfo;
